import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { v2 as cloud } from 'cloudinary';
import { env } from '../core/runtime.js';
import { route } from '../core/routes.js';
import { check, found } from '../core/errors.js';
import { owned, accessibleLesson } from './access.js';
import { MediaAsset } from '../db/catalog.js';
export const media = Router();
function configure() {
  check(
    env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET &&
      env.CLOUDINARY_UPLOAD_PRESET,
    503,
    'MEDIA_UNCONFIGURED',
    'Media service is unavailable',
  );
  cloud.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return { secret: env.CLOUDINARY_API_SECRET, preset: env.CLOUDINARY_UPLOAD_PRESET };
}
route(media, 'signUpload', async (c, b) => {
  await owned(c, c.id, true);
  const cfg = configure();
  check(
    b.kind === 'video'
      ? ['mp4', 'webm'].includes(b.format)
      : b.format === 'pdf' && b.bytes <= 10 * 1024 * 1024,
    422,
    'INVALID_MEDIA',
    'Unsupported media type or size',
  );
  const publicId = 'edumitra/' + c.id + '/' + randomUUID() + (b.kind === 'raw' ? '.pdf' : '');
  const asset = await MediaAsset.create({
    ...b,
    courseId: c.id,
    ownerId: c.actor.userId,
    publicId,
  });
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: publicId,
    type: 'authenticated',
    overwrite: false,
    allowed_formats: b.format,
    upload_preset: cfg.preset,
  };
  return {
    mediaId: asset.id,
    url: 'https://api.cloudinary.com/v1_1/' + env.CLOUDINARY_CLOUD_NAME + '/' + b.kind + '/upload',
    params: {
      ...params,
      overwrite: 'false',
      api_key: env.CLOUDINARY_API_KEY!,
      signature: cloud.utils.api_sign_request(params, cfg.secret),
    },
  };
});
route(media, 'confirmUpload', async (c) => {
  configure();
  const asset = found(await MediaAsset.findOne({ _id: c.id, ownerId: c.actor.userId }));
  await owned(c, asset.courseId, true);
  const remote = await cloud.api.resource(asset.publicId, {
    resource_type: asset.kind,
    type: 'authenticated',
  });
  check(
    remote.type === 'authenticated' &&
      remote.resource_type === asset.kind &&
      remote.bytes === asset.bytes &&
      (asset.kind === 'raw' ? remote.public_id.endsWith('.pdf') : remote.format === asset.format),
    422,
    'MEDIA_MISMATCH',
    'Uploaded media failed verification',
  );
  if (asset.kind === 'raw') {
    const url = cloud.utils.private_download_url(asset.publicId, '', {
      resource_type: 'raw',
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + 60,
    });
    const response = await fetch(url, {
      headers: { Range: 'bytes=0-4' },
      signal: AbortSignal.timeout(8000),
    });
    const reader = response.body?.getReader();
    check(response.ok && reader, 502, 'MEDIA_PROVIDER', 'Media verification unavailable');
    let prefix = '';
    try {
      while (prefix.length < 5) {
        const chunk = await reader.read();
        if (chunk.done) break;
        prefix += Buffer.from(chunk.value.subarray(0, 5 - prefix.length)).toString('latin1');
      }
    } finally {
      await reader.cancel();
    }
    check(prefix === '%PDF-', 422, 'MEDIA_MISMATCH', 'Expected a PDF document');
  }
  asset.status = 'verified';
  await asset.save();
  return { mediaId: asset.id };
});
route(media, 'mediaAccess', async (c) => {
  const lesson = await accessibleLesson(c, c.id);
  configure();
  const asset = found(
    await MediaAsset.findOne({
      _id: lesson.mediaId ?? null,
      courseId: lesson.courseId,
      status: 'verified',
    }),
  );
  const expiry = Math.floor(Date.now() / 1000) + 300;
  return {
    url: cloud.utils.private_download_url(
      asset.publicId,
      asset.kind === 'raw' ? '' : asset.format,
      { type: 'authenticated', resource_type: asset.kind, expires_at: expiry },
    ),
    expiresAt: new Date(expiry * 1000).toISOString(),
  };
});
