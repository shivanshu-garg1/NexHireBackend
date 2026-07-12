import redis from "../config/redis.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
} from "../utils/jwt.js";

const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    let decoded;
    try {
      decoded = verifyToken(refreshToken);
      console.log(decoded);
    } catch (err) {
      return res
        .status(403)
        .json({ message: "Invalid or expired refresh token" });
    }

    const user = decoded;
    const userID = decoded.id

    const storedToken = await redis.get(userID.toString());

    if (!storedToken) {
      return res.status(403).json({ message: "Session expired" });
    }

    if (storedToken !== refreshToken) {
      return res.status(403).json({ message: "Token mismatch" });
    }

    const newAccessToken = generateAccessToken( {id:user.id,email:user.email,role:user.role} );

    const newRefreshToken = generateRefreshToken( {id:user.id,email:user.email,role:user.role} );

    await redis.set(userID.toString(), newRefreshToken, "EX", 7 * 24 * 60 * 60);
    await redis.set(`access:${userID.toString()}`, newAccessToken, "EX", 3600);

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      accessToken: newAccessToken,
    });
  } catch (err) {
    console.error("Refresh token error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export default refreshAccessToken;
