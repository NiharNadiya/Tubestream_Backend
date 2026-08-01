import mongoose, { Schema } from "mongoose";

/**
 * One document per "A subscribes to B" relationship — not one document
 * per user with an array of subscribers. This is what lets the
 * aggregation pipeline in getUserChannelProfile() count subscribers
 * efficiently with $lookup + $size, and it's also why the collection
 * name Mongoose derives ("Subscription" -> "subscriptions") matches the
 * `from: "subscriptions"` used in that pipeline.
 */
const subscriptionSchema = new Schema(
    {
        // The user who is doing the subscribing.
        subscriber: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },
        // The channel (also a User document) being subscribed to.
        channel: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

export const Subscription = mongoose.model("Subscription", subscriptionSchema);
