import asyncHandler from "express-async-handler";
import { User } from "../models/index.js";
import generateToken from "../config/generateToken.js";
import { Op } from "sequelize";
import { transformResponse } from "../utils/transformResponse.js";

// @desc   Register a new user
// @route  POST /api/user
// @access Public
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, photo } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Please enter all mandatory fields");
  }

  // Check if user already exists
  const userExists = await User.findOne({ where: { email } });
  if (userExists) {
    res.status(400);
    throw new Error("User already exists");
  }

  // Create user (password will be hashed automatically by hook)
  const user = await User.create({
    name,
    email,
    password,
    photo,
  });

  if (user) {
    const userResponse = {
      _id: user.id,
      id: user.id,
      name: user.name,
      email: user.email,
      photo: user.photo,
      pic: user.photo,
      token: generateToken(user.id),
    };
    res.status(201).json(userResponse);
  } else {
    res.status(400);
    throw new Error("Failed to create user");
  }
});

// @desc   Authenticate user & get token
// @route  POST /api/user/login
// @access Public
const authUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ where: { email } });

  if (user && (await user.matchPassword(password))) {
    const userResponse = {
      _id: user.id,
      id: user.id,
      name: user.name,
      email: user.email,
      photo: user.photo,
      pic: user.photo,
      token: generateToken(user.id),
    };
    res.json(userResponse);
  } else {
    res.status(400);
    throw new Error("Invalid email or password");
  }
});

// @desc   Get all users except logged-in user
// @route  GET /api/user?search=keyword
// @access Private
const allUsers = asyncHandler(async (req, res) => {
  const search = req.query.search ? req.query.search : "";

  const users = await User.findAll({
    where: {
      [Op.or]: [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ],
      id: { [Op.ne]: req.user.id }, 
    },
    attributes: { exclude: ["password"] }, 
  });

  res.json(transformResponse(users));
});

// @desc   Get current user profile
// @route  GET /api/user/profile
// @access Private
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    attributes: { exclude: ["password"] },
  });

  if (user) {
    const userResponse = {
      _id: user.id,
      id: user.id,
      name: user.name,
      email: user.email,
      photo: user.photo,
      pic: user.photo,
    };
    res.json(userResponse);
  } else {
    res.status(404);
    throw new Error("User not found");
  }
});

export { registerUser, authUser, allUsers, getUserProfile };
