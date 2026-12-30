import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const ConversionEventSchema = new Schema(
  {
    eventKey: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    eventName: {
      type: String,
      enum: ["Purchase", "SubscriptionRenewal"],
      required: true,
    },
    purchaseType: {
      type: String,
      enum: [
        "first_subscription",
        "resubscription",
        "subscription_renewal",
        "one_time_pix",
        "one_time_pix_renewal",
      ],
      required: true,
    },
    isNewAcquisition: { type: Boolean, default: false },
    stripeSessionId: { type: String, default: "", index: true },
    stripeInvoiceId: { type: String, default: "" },
    amount: { type: Number, required: true },
    currency: { type: String, default: "BRL" },
    capiSent: { type: Boolean, default: false },
    pixelTrackedAt: { type: Date },
  },
  { timestamps: true }
);

export type ConversionEventDoc = InferSchemaType<typeof ConversionEventSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const ConversionEvent: Model<ConversionEventDoc> =
  (mongoose.models.ConversionEvent as Model<ConversionEventDoc>) ||
  mongoose.model<ConversionEventDoc>("ConversionEvent", ConversionEventSchema);
