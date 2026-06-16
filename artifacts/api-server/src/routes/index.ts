import { Router, type IRouter } from "express";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import itemsRouter from "./items";
import dashboardRouter from "./dashboard";
import authRouter from "./auth";
import adminUsersRouter from "./adminUsers";
import claimsRouter from "./claims";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(categoriesRouter);
router.use(itemsRouter);
router.use(claimsRouter);
router.use(adminUsersRouter);
router.use(dashboardRouter);
router.use(storageRouter);

export default router;
