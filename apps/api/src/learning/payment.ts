/** Phase 2 invokes this boundary from its verified-payment transaction. No HTTP grant route exists. */
export interface VerifiedPaymentEnrollment {
  orderId: string;
  paymentId: string;
}
export interface PaidEnrollmentService {
  fulfillVerifiedOrder(input: VerifiedPaymentEnrollment): Promise<{ enrollmentId: string }>;
}
