import { Schema } from 'mongoose';
export const string = <R extends boolean = true>(maxlength = 200, required: R = true as R) => ({
  type: String,
  trim: true,
  required,
  maxlength,
});
export const integer = (min = 0, max = Number.MAX_SAFE_INTEGER, initial?: number) => ({
  type: Number,
  required: true,
  min,
  max,
  validate: Number.isSafeInteger,
  default: initial,
});
export const fraction = (max = 1) => ({ type: Number, min: 0, max, required: true, default: 0 });
export const ref = <R extends boolean = true>(model: string, required: R = true as R) => ({
  type: Schema.Types.ObjectId,
  ref: model,
  required,
});
export const date = <R extends boolean = true>(required: R = true as R) => ({
  type: Date,
  required,
});
export const values = <T extends string>(options: readonly T[], initial: T) =>
  ({ type: String, enum: [...options], default: initial, required: true }) as const;
export const privateText = <R extends boolean = true>(required: R = true as R) => ({
  ...string(10000, required),
  select: false,
});
export const list = (limit: number, size = 300) => ({
  type: [{ type: String, maxlength: size }],
  default: () => [],
  validate: (v: string[]) => v.length <= limit,
});
export const boolean = (initial = false) => ({ type: Boolean, default: initial, required: true });
export const options = {
  timestamps: true as const,
  strict: 'throw' as const,
  versionKey: false as const,
  toJSON: {
    transform(_doc: unknown, ret: Record<string, unknown>) {
      for (const key of [
        'passwordHash',
        'tokenHash',
        'answer',
        'answers',
        'payload',
        'embedding',
        'googleSub',
        'oauthVerifier',
      ])
        delete ret[key];
      return ret;
    },
  },
};
