import users from "../models/user.model.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
} from "../utils/jwt.js";
import { hashedPassword, comparePassword } from "../utils/bcrypt.js";
import { sendEmail } from "../utils/sendEmail.js";
import redis from "../config/redis.js";

const signUp = async (req, res) => {
  const { name, email, role, password } = req.body;

  if (!name || !email || !role || !password) {
    return res.status(400).json({ message: "All Fields required" });
  }

  try {
    const exists = await users.findOne({ email });

    if (exists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hash = await hashedPassword(password);
    const newUser = await users.create({
      name,
      email,
      role,
      password: hash,
    });
    const accessToken = generateAccessToken({id:newUser._id,email:newUser.email,role:newUser.role});
    const refreshToken = generateRefreshToken({id:newUser._id,email:newUser.email,role:newUser.role});
    await redis.set(
      newUser._id.toString(),
      refreshToken,
      "EX",
      7 * 24 * 60 * 60,
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.status(201).json({
      message: "User registered successfully",
      accessToken,
    });

    sendEmail(
      newUser.email,
      "Welcome to NexHire",
      role === "job seeker"
        ? `Hello ${newUser.name}\n\nGet Your Dream Job`
        : `Hello ${newUser.name}\n\nHire Talent`,
    ).catch(console.error);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server error" });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "All Fields requires" });
  }

  try {
    const user = await users.findOne({ email });
    // console.log(user);

    if (!user) {
      return res.status(400).json({ message: "User does not exists" });
    }

    const compare = await comparePassword(password, user.password);
    if (!compare) {
      return res.status(400).json({ message: "Password Does not match" });
    }
    const accessToken = generateAccessToken({id:user.id,email:user.email,role:user.role});
    const refreshToken = generateRefreshToken({id:user.id,email:user.email,role:user.role});

    await redis.set(`access:${user._id.toString()}`,accessToken,"EX",3600)

    await redis.set(user._id.toString(), refreshToken, "EX", 7 * 24 * 60 * 60);
    res
      .cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      .json({ message: "Logged in successfully", accessToken });
  } catch (error) {
    console.log("Error" + error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      try {
        const decoded = verifyToken(refreshToken);

        await redis.del(decoded.id);
      } catch (err) {
        console.log("Invalid refresh token");
      }
    }

    res.clearCookie("refreshToken");

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (err) {
    return res.status(500).json({
      message: "Logout failed",
    });
  }
};

const profile = (req,res)=>{
  return res.status(200).json({user:req.user})
}
export default { signUp, login, logout, profile  };
