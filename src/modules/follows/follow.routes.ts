import { Router } from "express";
import { authentication } from "../../middlewares/authentication.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";

import {
  follow,
  unfollow,
  acceptRequest,
  rejectRequest,
  getMyFollowRequests,
} from "./follow.controller.js";

import { followUserSchema, unfollowUserSchema,followRequestActionSchema } from "./follow.validation.js";

const router = Router();

router.post("/", authentication, validate(followUserSchema), follow);

router.delete(
  "/:followingId",
  authentication,
  validate(unfollowUserSchema),
  unfollow,
);
router.patch(
  "/requests/:followerId/accept",
  authentication,
  validate(followRequestActionSchema, "params"),
  acceptRequest,
);

router.delete("/requests/:followerId/reject",authentication,validate(followRequestActionSchema, "params"),rejectRequest,);
router.get("/requests", authentication, getMyFollowRequests);
export default router;
