import { asyncHandler } from "../utils/asyncHandler.js";
import { apiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import { apiResponse } from "../utils/apiResponse.js"
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
const registerUser = asyncHandler(async (req,res)=>{
    //take  user information from frontend
    //validation - not empty
    //check if user is already exist
    //check for images , check for avatar
    //upload them to cloudinary,avatar check
    //create user object - create entry in db
    //remove password and and refresh token field from the response
    //check for user creation
    //return response

    const{fullName,email,password,username}=req.body
    // console.log(req.body);
    // console.log(req.files);

    if([fullName,email,password,username].some((fields)=>fields?.trim()==="")){
        throw new apiError(400,"All fields must be filled!")
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        throw new apiError(400, "Please enter a valid email address");
    }

    const passwordRegex =/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!passwordRegex.test(password)) {
        throw new apiError(
            400,
            "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character."
        );
    }

    // const usernameExist = await User.findOne({username});

    // if(usernameExist ){
    //     throw new apiError(409,"username already exists!")
    // }

    // const emailExist = await User.findOne({email});

    // if( emailExist){
    //     throw new apiError(409,"email already exists!")
    // }
    const existingUser = await User.findOne({
        $or: [{ username }, { email }]
    });
    
    if (existingUser) {
        throw new apiError(409, "Username or email already exists!");
    }

   const avatarLoacalPath = req.files?.avatar[0]?.path;
//    const coverImageLocalPath = req.files?.coverImage[0]?.path;
    let coverImageLocalPath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length>0){
        coverImageLocalPath = req.files?.coverImage[0]?.path;
    }

   if(!avatarLoacalPath){
    throw new apiError(400,"Avatar file is required!");
   }
   

   const avatar = await uploadOnCloudinary(avatarLoacalPath);
   const coverImage = await uploadOnCloudinary(coverImageLocalPath);

  if(!avatar){
    throw new apiError(400,"Avatar file is required!");
  }

  const user = await User.create({
    fullName,
    username: username.toLowerCase(),
    avatar:avatar.url,
    email,
    password,
    coverImage: coverImage?.url || ""


  })

  const createdUser = await User.findById(user._id).select(
    " -password -refreshToken"
  );

  if(!createdUser){
    throw new apiError(500,"Something went wrong while registering the user!")
  }


  return res.status(201).json(
    new apiResponse(200,createdUser,"User Registered Successfully!!")
  )

    // console.log("email:",email);
})

/**
 * Shared by loginUser and refreshAccessToken. Generates a new access +
 * refresh token pair for a user, saves the refresh token on the User
 * document (so refreshAccessToken can later verify it matches), and
 * returns both tokens to the caller.
 */
const generateAccessAndRefreshTokens = async (userId) => {
    try {
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        // validateBeforeSave: false — we're only updating one field here,
        // so skip re-running the full schema validation (e.g. password
        // required checks) that would otherwise fire on every save().
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (error) {
        throw new apiError(500, "Something went wrong while generating access and refresh tokens");
    }
};

const loginUser = asyncHandler(async (req, res) => {
    // take data from req.body
    // check login by username or email
    // find the user
    // check password
    // generate access and refresh token
    // send tokens via secure cookies

    const { email, username, password } = req.body;

    if (!username && !email) {
        throw new apiError(400, "Username or email is required");
    }

    const user = await User.findOne({
        $or: [{ username }, { email }]
    });

    if (!user) {
        throw new apiError(404, "User does not exist");
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        throw new apiError(401, "Invalid user credentials");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

    // Re-fetch so the response doesn't leak the password/refreshToken
    // fields — cheaper than mutating the in-memory `user` object by hand.
    const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

    // httpOnly + secure: the cookie is invisible to client-side JS (XSS
    // protection) and only sent over HTTPS. Only the server can read/clear it.
    const options = {
        httpOnly: true,
        secure: true,
    };

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new apiResponse(
                200,
                { user: loggedInUser, accessToken, refreshToken },
                "User logged in successfully"
            )
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    // req.user is attached by the verifyJWT auth middleware, which must
    // run before this handler on the route.
    await User.findByIdAndUpdate(
        req.user._id,
        {
            // $unset removes the field entirely rather than setting it to
            // null/undefined, so a stale refresh token can never be reused.
            $unset: { refreshToken: 1 }
        },
        { new: true }
    );

    const options = {
        httpOnly: true,
        secure: true,
    };

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new apiResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    // Read the refresh token from the cookie, or fall back to the body
    // (useful for mobile clients that can't rely on cookies).
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken;

    if (!incomingRefreshToken) {
        throw new apiError(401, "Unauthorized request");
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        );

        const user = await User.findById(decodedToken?._id);

        if (!user) {
            throw new apiError(401, "Invalid refresh token");
        }

        // Compare against what's stored on the user — this is what makes
        // logout actually invalidate the token, and lets you detect reuse
        // of an old/rotated refresh token.
        if (incomingRefreshToken !== user?.refreshToken) {
            throw new apiError(401, "Refresh token is expired or has been used");
        }

        const options = {
            httpOnly: true,
            secure: true,
        };

        const { accessToken, refreshToken: newRefreshToken } =
            await generateAccessAndRefreshTokens(user._id);

        return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", newRefreshToken, options)
            .json(
                new apiResponse(
                    200,
                    { accessToken, refreshToken: newRefreshToken },
                    "Access token refreshed"
                )
            );
    } catch (error) {
        throw new apiError(401, error?.message || "Invalid refresh token");
    }
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    // req.user is attached by the verifyJWT auth middleware.
    const user = await User.findById(req.user?._id);
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

    if (!isPasswordCorrect) {
        throw new apiError(400, "Invalid old password");
    }

    user.password = newPassword;
    // NOT validateBeforeSave: false here — we want the schema's password
    // pre-save hook (hashing) to run on this save.
    await user.save();

    return res
        .status(200)
        .json(new apiResponse(200, {}, "Password changed successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new apiResponse(200, req.user, "Current user fetched successfully"));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
    const { fullName, email } = req.body;

    if (!fullName || !email) {
        throw new apiError(400, "All fields are required");
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: { fullName, email }
        },
        { new: true } // return the updated document, not the pre-update one
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new apiResponse(200, user, "Account details updated successfully"));
});

const updateUserAvatar = asyncHandler(async (req, res) => {
    // Assumes a single-file upload middleware (e.g. multer .single('avatar'))
    // on this route, unlike registerUser's .fields() setup.
    const avatarLocalPath = req.file?.path;

    if (!avatarLocalPath) {
        throw new apiError(400, "Avatar file is missing");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);

    if (!avatar.url) {
        throw new apiError(400, "Error while uploading avatar");
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: { avatar: avatar.url }
        },
        { new: true }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new apiResponse(200, user, "Avatar updated successfully"));
});

const updateUserCoverImage = asyncHandler(async (req, res) => {
    const coverImageLocalPath = req.file?.path;

    if (!coverImageLocalPath) {
        throw new apiError(400, "Cover image file is missing");
    }

    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if (!coverImage.url) {
        throw new apiError(400, "Error while uploading cover image");
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: { coverImage: coverImage.url }
        },
        { new: true }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new apiResponse(200, user, "Cover image updated successfully"));
});

const getUserChannelProfile = asyncHandler(async (req, res) => {
    const { username } = req.params;

    if (!username?.trim()) {
        throw new apiError(400, "Username is missing");
    }

    // An aggregation pipeline, not a simple findOne, because we need
    // computed fields (subscriber counts, "am I subscribed") that don't
    // exist as stored fields on the User document.
    const channel = await User.aggregate([
        {
            $match: { username: username?.toLowerCase() }
        },
        {
            // Everyone who subscribes to this channel: find Subscription
            // docs where `channel` equals this user's _id.
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers"
            }
        },
        {
            // Everyone this user subscribes to: find Subscription docs
            // where `subscriber` equals this user's _id.
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedTo"
            }
        },
        {
            $addFields: {
                subscribersCount: { $size: "$subscribers" },
                channelsSubscribedToCount: { $size: "$subscribedTo" },
                isSubscribed: {
                    $cond: {
                        if: { $in: [req.user?._id, "$subscribers.subscriber"] },
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            // Only send back the fields the frontend actually needs —
            // not the full user document (password, refreshToken, etc.).
            $project: {
                fullName: 1,
                username: 1,
                subscribersCount: 1,
                channelsSubscribedToCount: 1,
                isSubscribed: 1,
                avatar: 1,
                coverImage: 1,
                email: 1
            }
        }
    ]);

    if (!channel?.length) {
        throw new apiError(404, "Channel does not exist");
    }

    return res
        .status(200)
        .json(new apiResponse(200, channel[0], "User channel fetched successfully"));
});

const getWatchHistory = asyncHandler(async (req, res) => {
    const user = await User.aggregate([
        {
            // req.user._id from the JWT is a string; aggregate() doesn't
            // run it through Mongoose's normal casting, so it has to be
            // converted to an ObjectId by hand here.
            $match: { _id: new mongoose.Types.ObjectId(req.user._id) }
        },
        {
            $lookup: {
                from: "videos",
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline: [
                    {
                        // For each video, also pull in its owner's basic
                        // info via a nested lookup — a sub-pipeline inside
                        // the outer $lookup.
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                {
                                    $project: {
                                        fullName: 1,
                                        username: 1,
                                        avatar: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        // $lookup always returns an array; the frontend
                        // just wants a single owner object per video.
                        $addFields: {
                            owner: { $first: "$owner" }
                        }
                    }
                ]
            }
        }
    ]);

    return res
        .status(200)
        .json(
            new apiResponse(
                200,
                user[0].watchHistory,
                "Watch history fetched successfully"
            )
        );
});

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
};
