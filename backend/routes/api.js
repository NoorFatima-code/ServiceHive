const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const router = express.Router();
const objectId = (id) => new mongoose.Types.ObjectId(id);
const validId = (id) => mongoose.Types.ObjectId.isValid(id);
const idFilter = (id) => ({ $in: [id, objectId(id)] });
const getCollection = (name) => mongoose.connection.db.collection(name);
const withTransaction = async (action) => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => action(session));
  } finally {
    await session.endSession();
  }
};
const bookingNotification = (userId, type, title, message, bookingId, createdAt) => ({
  userId,
  type,
  title,
  message,
  referenceId: bookingId,
  referenceType: "booking",
  isRead: false,
  readAt: null,
  createdAt
});
const handle = (action) => async (req, res) => {
  try {
    await action(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "The request could not be completed" });
  }
};

const requireAuth = async (req, res, next) => {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentication required" });
  }

  let decoded;
  try {
    decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
  if (!validId(decoded.userId)) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  const user = await getCollection("users").findOne(
    { _id: objectId(decoded.userId) },
    { projection: { passwordHash: 0 } }
  );
  if (!user || !user.isActive) {
    return res.status(401).json({ message: "Account is unavailable" });
  }
  req.user = user;
  next();
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "You are not allowed to perform this action" });
  }
  next();
};

const workerPipeline = (match, includePrivate = false, includeLocation = false) => [
  { $match: match },
  {
    $lookup: {
      from: "users",
      let: { workerUserId: "$userId" },
      pipeline: [
        { $match: { $expr: { $eq: ["$_id", "$$workerUserId"] } } },
        { $project: { passwordHash: 0, email: 0, phone: 0, address: 0 } }
      ],
      as: "userDetails"
    }
  },
  { $unwind: { path: "$userDetails", preserveNullAndEmptyArrays: true } },
  {
    $lookup: {
      from: "services",
      let: { workerId: "$_id" },
      pipeline: [
        { $match: { $expr: { $eq: ["$workerId", "$$workerId"] }, isActive: true } }
      ],
      as: "services"
    }
  },
  ...(includePrivate ? [{
    $lookup: {
      from: "reviews",
      let: { workerId: "$_id" },
      pipeline: [
        { $match: { $expr: { $eq: ["$workerId", "$$workerId"] } } },
        { $sort: { createdAt: -1 } },
        { $project: { customerId: 0 } }
      ],
      as: "reviews"
    }
  }] : []),
  { $project: {
    cnicEncrypted: 0,
    cnicDocument: 0,
    userId: 0,
    ...(includeLocation ? {} : { location: 0 }),
    "recentReviews.customerId": 0
  } }
];

// Public marketplace data
router.get("/categories", handle(async (_req, res) => {
  res.json(await getCollection("categories").find({ isActive: true }).sort({ name: 1 }).toArray());
}));

router.get("/workers/me", requireAuth, requireRole("worker"), handle(async (req, res) => {
  const workers = await getCollection("workers").aggregate(
    workerPipeline({ userId: idFilter(req.user._id) }, false, true)
  ).toArray();
  if (!workers.length) return res.status(404).json({ message: "Worker profile not found" });
  res.json(workers[0]);
}));

router.get("/workers/application/status", handle(async (_req, res) => {
  res.json({ available: Boolean(process.env.CNIC_ENCRYPTION_KEY) });
}));

router.post("/workers/application", requireAuth, requireRole("worker"), handle(async (req, res) => {
  const { categoryId, cnic, serviceArea } = req.body;
  if (!validId(categoryId) || !cnic || !serviceArea) {
    return res.status(400).json({ message: "Category, CNIC, and service area are required" });
  }
  const encryptionSecret = process.env.CNIC_ENCRYPTION_KEY;
  if (!encryptionSecret) {
    return res.status(503).json({ message: "Worker applications are not configured on this server" });
  }
  if (await getCollection("workers").findOne({ userId: idFilter(req.user._id) })) {
    return res.status(409).json({ message: "A worker profile already exists for this account" });
  }
  const category = await getCollection("categories").findOne({
    _id: objectId(categoryId),
    isActive: true
  });
  if (!category) return res.status(400).json({ message: "Select an active service category" });

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(
    "aes-256-gcm",
    crypto.createHash("sha256").update(encryptionSecret).digest(),
    iv
  );
  const encryptedCnic = Buffer.concat([
    cipher.update(String(cnic).trim(), "utf8"),
    cipher.final()
  ]);
  const now = new Date();
  const result = await getCollection("workers").insertOne({
    userId: req.user._id,
    profession: category.name,
    categoryIds: [category._id],
    skills: [],
    experienceYears: 0,
    bio: "",
    cnicEncrypted: `v1:${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${encryptedCnic.toString("hex")}`,
    cnicDocument: "",
    approvalStatus: "pending",
    rejectionReason: "",
    serviceAreas: [String(serviceArea).trim()],
    availability: [],
    ratingSummary: { average: 0, count: 0 },
    recentReviews: [],
    createdAt: now,
    updatedAt: now
  });
  res.status(201).json({ message: "Worker application submitted", workerId: result.insertedId });
}));

router.get("/workers", handle(async (_req, res) => {
  const workers = await getCollection("workers").aggregate(
    workerPipeline({ approvalStatus: "approved" })
  ).toArray();
  res.json(workers);
}));

router.get("/workers/nearby", handle(async (req, res) => {
  const longitude = Number(req.query.longitude);
  const latitude = Number(req.query.latitude);
  const radiusKm = req.query.radiusKm === undefined ? 15 : Number(req.query.radiusKm);
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return res.status(400).json({ message: "Valid longitude and latitude are required" });
  }
  if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) {
    return res.status(400).json({ message: "Search radius must be greater than 0 and no more than 100 km" });
  }
  const pipeline = workerPipeline({ approvalStatus: "approved" });
  const workers = await getCollection("workers").aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [longitude, latitude] },
        key: "location",
        distanceField: "distanceMeters",
        maxDistance: radiusKm * 1000,
        spherical: true,
        query: { approvalStatus: "approved" }
      }
    },
    ...pipeline.slice(1, -1),
    { $set: { distanceKm: { $divide: ["$distanceMeters", 1000] } } },
    { ...pipeline[pipeline.length - 1], $project: { ...pipeline[pipeline.length - 1].$project, distanceMeters: 0 } }
  ]).toArray();
  res.json(workers);
}));

router.get("/workers/category/:categoryId", handle(async (req, res) => {
  const { categoryId } = req.params;
  if (!validId(categoryId)) return res.status(400).json({ message: "Invalid category ID" });
  const workers = await getCollection("workers").aggregate(workerPipeline({
    approvalStatus: "approved",
    categoryIds: { $in: [objectId(categoryId), categoryId] }
  })).toArray();
  res.json(workers);
}));

router.get("/workers/:id", handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid worker ID" });
  const workers = await getCollection("workers").aggregate(
    workerPipeline({ _id: objectId(id), approvalStatus: "approved" }, true)
  ).toArray();
  if (!workers.length) return res.status(404).json({ message: "Worker not found" });
  res.json(workers[0]);
}));

router.get("/services/category/:categoryId", handle(async (req, res) => {
  const { categoryId } = req.params;
  if (!validId(categoryId)) return res.status(400).json({ message: "Invalid category ID" });
  res.json(await getCollection("services").aggregate([
    { $match: { categoryId: { $in: [objectId(categoryId), categoryId] }, isActive: true } },
    { $lookup: { from: "workers", localField: "workerId", foreignField: "_id", as: "worker" } },
    { $unwind: "$worker" },
    { $match: { "worker.approvalStatus": "approved" } },
    { $project: { worker: 0 } }
  ]).toArray());
}));

router.get("/services/:id", handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid service ID" });
  const services = await getCollection("services").aggregate([
    { $match: { _id: objectId(id), isActive: true } },
    {
      $lookup: {
        from: "workers",
        let: { workerId: "$workerId" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$workerId"] }, approvalStatus: "approved" } },
          {
            $project: {
              profession: 1,
              skills: 1,
              experienceYears: 1,
              bio: 1,
              approvalStatus: 1,
              serviceAreas: 1,
              availability: 1,
              ratingSummary: 1
            }
          }
        ],
        as: "workerDetails"
      }
    },
    { $unwind: "$workerDetails" },
    { $match: { "workerDetails.approvalStatus": "approved" } },
    { $lookup: { from: "categories", localField: "categoryId", foreignField: "_id", as: "categoryDetails" } }
  ]).toArray();
  if (!services.length) return res.status(404).json({ message: "Service not found" });
  res.json(services[0]);
}));

router.get("/services", handle(async (_req, res) => {
  res.json(await getCollection("services").aggregate([
    { $match: { isActive: true } },
    { $lookup: { from: "workers", localField: "workerId", foreignField: "_id", as: "worker" } },
    { $unwind: "$worker" },
    { $match: { "worker.approvalStatus": "approved" } },
    { $project: { worker: 0 } }
  ]).toArray());
}));

router.get("/search", handle(async (req, res) => {
  const keyword = String(req.query.q || "").trim();
  if (!keyword) return res.status(400).json({ message: "Search keyword required" });
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  res.json(await getCollection("services").aggregate([
    {
      $match: {
        $or: [
          { serviceName: { $regex: escaped, $options: "i" } },
          { description: { $regex: escaped, $options: "i" } }
        ],
        isActive: true
      }
    },
    { $lookup: { from: "workers", localField: "workerId", foreignField: "_id", as: "worker" } },
    { $unwind: "$worker" },
    { $match: { "worker.approvalStatus": "approved" } },
    { $project: { worker: 0 } }
  ]).toArray());
}));

router.get("/packages", handle(async (_req, res) => {
  res.json(await getCollection("packages").find({ isActive: true }).toArray());
}));

// User profile and worker-owned catalog
router.get("/auth/me", requireAuth, handle(async (req, res) => {
  res.json({ ...req.user, id: req.user._id });
}));

router.patch("/auth/me", requireAuth, handle(async (req, res) => {
  const allowed = ["fullName", "phone", "city", "address", "profileImage"];
  const updates = Object.fromEntries(
    allowed.filter((key) => typeof req.body[key] === "string")
      .map((key) => [key, req.body[key].trim()])
  );
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No supported profile changes provided" });
  }
  updates.updatedAt = new Date();
  await getCollection("users").updateOne({ _id: req.user._id }, { $set: updates });
  res.json({ ...req.user, ...updates, id: req.user._id });
}));

router.patch("/workers/me", requireAuth, requireRole("worker"), handle(async (req, res) => {
  const allowed = ["skills", "experienceYears", "bio", "serviceAreas", "availability", "location"];
  const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined)
    .map((key) => [key, req.body[key]]));
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: "No supported worker profile changes provided" });
  }
  if (updates.location !== undefined &&
      (!updates.location || updates.location.type !== "Point" ||
       !Array.isArray(updates.location.coordinates) || updates.location.coordinates.length !== 2 ||
       !Number.isFinite(updates.location.coordinates[0]) || updates.location.coordinates[0] < -180 ||
       updates.location.coordinates[0] > 180 || !Number.isFinite(updates.location.coordinates[1]) ||
       updates.location.coordinates[1] < -90 || updates.location.coordinates[1] > 90)) {
    return res.status(400).json({ message: "Location must be a GeoJSON Point with valid longitude and latitude" });
  }
  updates.updatedAt = new Date();
  const result = await getCollection("workers").updateOne(
    { userId: idFilter(req.user._id) },
    { $set: updates }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Worker profile not found" });
  res.json({ message: "Worker profile updated" });
}));

router.post("/workers/me/services", requireAuth, requireRole("worker"), handle(async (req, res) => {
  const { categoryId, serviceName, description, minPrice, maxPrice, estimatedDuration } = req.body;
  if (!validId(categoryId) || !serviceName || !Number.isFinite(Number(minPrice))) {
    return res.status(400).json({ message: "A category, service name, and minimum price are required" });
  }
  const [worker, category] = await Promise.all([
    getCollection("workers").findOne({ userId: idFilter(req.user._id) }),
    getCollection("categories").findOne({ _id: objectId(categoryId), isActive: true })
  ]);
  if (!worker) return res.status(404).json({ message: "Worker profile not found" });
  if (!category) return res.status(400).json({ message: "Select an active category" });
  const result = await getCollection("services").insertOne({
    workerId: worker._id,
    categoryId: objectId(categoryId),
    serviceName: String(serviceName).trim(),
    description: String(description || "").trim(),
    minPrice: Number(minPrice),
    maxPrice: Number(maxPrice || minPrice),
    estimatedDuration: Number(estimatedDuration || 0),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  await getCollection("workers").updateOne(
    { _id: worker._id },
    { $addToSet: { categoryIds: objectId(categoryId) }, $set: { updatedAt: new Date() } }
  );
  res.status(201).json({ serviceId: result.insertedId });
}));

router.patch("/workers/me/services/:id", requireAuth, requireRole("worker"), handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid service ID" });
  const worker = await getCollection("workers").findOne({ userId: idFilter(req.user._id) });
  if (!worker) return res.status(404).json({ message: "Worker profile not found" });
  const allowed = ["serviceName", "description", "minPrice", "maxPrice", "estimatedDuration", "isActive"];
  const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined)
    .map((key) => [key, req.body[key]]));
  updates.updatedAt = new Date();
  const result = await getCollection("services").updateOne(
    { _id: objectId(id), workerId: worker._id }, { $set: updates }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Service not found" });
  res.json({ message: "Service updated" });
}));

router.delete("/workers/me/services/:id", requireAuth, requireRole("worker"), handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid service ID" });
  const worker = await getCollection("workers").findOne({ userId: idFilter(req.user._id) });
  if (!worker) return res.status(404).json({ message: "Worker profile not found" });
  const result = await getCollection("services").updateOne(
    { _id: objectId(id), workerId: worker._id }, { $set: { isActive: false, updatedAt: new Date() } }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Service not found" });
  res.json({ message: "Service deactivated" });
}));

// Booking lifecycle
router.get("/bookings", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("bookings").find({}).sort({ createdAt: -1 }).toArray());
}));

router.post("/bookings", requireAuth, requireRole("customer"), handle(async (req, res) => {
  const { workerId, serviceId, bookingDate, address, problemDescription, additionalNotes } = req.body;
  if (!validId(workerId) || !validId(serviceId) || !bookingDate ||
      !address || typeof address.city !== "string" || typeof address.street !== "string") {
    return res.status(400).json({ message: "Worker, service, date, and address are required" });
  }
  const date = new Date(bookingDate);
  if (Number.isNaN(date.getTime())) return res.status(400).json({ message: "Invalid booking date" });
  const [worker, service] = await Promise.all([
    getCollection("workers").findOne({ _id: objectId(workerId), approvalStatus: "approved" }),
    getCollection("services").findOne({ _id: objectId(serviceId), isActive: true })
  ]);
  if (!worker || String(service?.workerId) !== String(worker._id)) {
    return res.status(404).json({ message: "The selected professional or service is unavailable" });
  }
  const actualCategory = await getCollection("categories").findOne({ _id: service.categoryId });
  const now = new Date();
  const record = {
    _id: new mongoose.Types.ObjectId(),
    customerId: req.user._id,
    workerId: worker._id,
    serviceId: service._id,
    serviceSnapshot: {
      serviceName: service.serviceName,
      categoryName: actualCategory?.name || "",
      agreedPrice: service.minPrice
    },
    bookingDate: date,
    address: { city: address.city.trim(), street: address.street.trim() },
    problemDescription: String(problemDescription || "").trim(),
    additionalNotes: String(additionalNotes || "").trim(),
    status: "pending",
    statusHistory: [{ status: "pending", changedAt: now }],
    createdAt: now,
    updatedAt: now
  };
  const serviceName = service.serviceName || "service";
  const notifications = [
    bookingNotification(
      req.user._id,
      "booking_request",
      "Booking request sent",
      `Your request for ${serviceName} has been sent.`,
      record._id,
      now
    ),
    bookingNotification(
      worker.userId,
      "booking_request",
      "New booking request",
      `A customer requested ${serviceName}.`,
      record._id,
      now
    )
  ];
  await withTransaction(async (session) => {
    await getCollection("bookings").insertOne(record, { session });
    await getCollection("notifications").insertMany(notifications, { session });
  });
  res.status(201).json({ message: "Booking created successfully", bookingId: record._id });
}));

router.get("/bookings/mine", requireAuth, requireRole("customer", "admin"), handle(async (req, res) => {
  const customerId = req.user.role === "admin" && req.query.customerId
    ? req.query.customerId : req.user._id;
  if (!validId(customerId)) return res.status(400).json({ message: "Invalid customer ID" });
  res.json(await getCollection("bookings").find({ customerId: idFilter(customerId) })
    .sort({ createdAt: -1 }).toArray());
}));

router.get("/bookings/worker/mine", requireAuth, requireRole("worker", "admin"), handle(async (req, res) => {
  const workerId = req.user.role === "admin" ? req.query.workerId : null;
  let filter;
  if (workerId) {
    if (!validId(workerId)) return res.status(400).json({ message: "Invalid worker ID" });
    filter = { workerId: idFilter(workerId) };
  } else {
    const worker = await getCollection("workers").findOne({ userId: idFilter(req.user._id) });
    if (!worker) return res.status(404).json({ message: "Worker profile not found" });
    filter = { workerId: worker._id };
  }
  res.json(await getCollection("bookings").find(filter).sort({ createdAt: -1 }).toArray());
}));

router.get("/bookings/customer/:customerId", requireAuth, handle(async (req, res) => {
  const { customerId } = req.params;
  if (!validId(customerId)) return res.status(400).json({ message: "Invalid customer ID" });
  if (req.user.role !== "admin" && String(req.user._id) !== customerId) {
    return res.status(403).json({ message: "You cannot view another user's bookings" });
  }
  res.json(await getCollection("bookings").find({ customerId: idFilter(customerId) }).toArray());
}));

router.get("/bookings/worker/:workerId", requireAuth, handle(async (req, res) => {
  const { workerId } = req.params;
  if (!validId(workerId)) return res.status(400).json({ message: "Invalid worker ID" });
  if (req.user.role !== "admin") {
    const worker = await getCollection("workers").findOne({ _id: objectId(workerId), userId: idFilter(req.user._id) });
    if (!worker) return res.status(403).json({ message: "You cannot view another worker's bookings" });
  }
  res.json(await getCollection("bookings").find({ workerId: idFilter(workerId) }).toArray());
}));

router.patch("/bookings/:id/status", requireAuth, handle(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowed = ["accepted", "rejected", "in_progress", "completed", "cancelled"];
  if (!validId(id) || !allowed.includes(status)) {
    return res.status(400).json({ message: "Invalid booking ID or status" });
  }
  const booking = await getCollection("bookings").findOne({ _id: objectId(id) });
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  if (req.user.role !== "admin") {
    const isCustomer = req.user.role === "customer" && String(booking.customerId) === String(req.user._id);
    const worker = req.user.role === "worker"
      ? await getCollection("workers").findOne({ _id: booking.workerId, userId: idFilter(req.user._id) })
      : null;
    if (!isCustomer && !worker) return res.status(403).json({ message: "You cannot update this booking" });
    if (isCustomer && status !== "cancelled") {
      return res.status(403).json({ message: "Customers may only cancel their own bookings" });
    }
    if (worker) {
      const transitions = {
        pending: ["accepted", "rejected"],
        accepted: ["in_progress", "completed"],
        in_progress: ["completed"]
      };
      if (!transitions[booking.status]?.includes(status)) {
        return res.status(409).json({ message: "This booking cannot transition to that status" });
      }
    }
  }
  const now = new Date();
  const workerProfile = await getCollection("workers").findOne({ _id: idFilter(booking.workerId) });
  const recipients = req.user.role === "worker"
    ? [booking.customerId]
    : req.user.role === "customer"
      ? [workerProfile?.userId]
      : [booking.customerId, workerProfile?.userId];
  const serviceName = booking.serviceSnapshot?.serviceName || "service";
  const descriptions = {
    accepted: ["Booking accepted", `Your ${serviceName} booking was accepted.`],
    rejected: ["Booking declined", `Your ${serviceName} booking was declined.`],
    in_progress: ["Work started", `Work has started on your ${serviceName} booking.`],
    completed: ["Booking completed", `Your ${serviceName} booking has been completed.`],
    cancelled: ["Booking cancelled", `The ${serviceName} booking was cancelled.`]
  };
  const [title, message] = descriptions[status];
  const notifications = [...new Set(recipients.filter(Boolean).map(String))]
    .map((recipientId) => bookingNotification(
      objectId(recipientId),
      `booking_${status}`,
      title,
      message,
      booking._id,
      now
    ));
  await withTransaction(async (session) => {
    await getCollection("bookings").updateOne({ _id: booking._id }, {
      $set: { status, updatedAt: now },
      $push: { statusHistory: { status, changedAt: now } }
    }, { session });
    if (notifications.length) {
      await getCollection("notifications").insertMany(notifications, { session });
    }
  });
  res.json({ message: "Booking status updated" });
}));

// Reviews, notifications, subscriptions, complaints, and payment records
router.get("/reviews", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("reviews").find({}).sort({ createdAt: -1 }).toArray());
}));

router.get("/reviews/customer/:customerId", requireAuth, handle(async (req, res) => {
  const { customerId } = req.params;
  if (!validId(customerId)) return res.status(400).json({ message: "Invalid customer ID" });
  if (req.user.role !== "admin" && String(req.user._id) !== customerId) {
    return res.status(403).json({ message: "You cannot view another user's reviews" });
  }
  res.json(await getCollection("reviews").find({ customerId: idFilter(customerId) })
    .sort({ createdAt: -1 }).toArray());
}));

router.get("/reviews/worker/:workerId", handle(async (req, res) => {
  const { workerId } = req.params;
  if (!validId(workerId)) return res.status(400).json({ message: "Invalid worker ID" });
  const worker = await getCollection("workers").findOne({
    _id: objectId(workerId),
    approvalStatus: "approved"
  });
  if (!worker) return res.status(404).json({ message: "Worker not found" });
  res.json(await getCollection("reviews").find(
    { workerId: idFilter(workerId) },
    { projection: { customerId: 0 } }
  )
    .sort({ createdAt: -1 }).toArray());
}));

router.post("/reviews", requireAuth, requireRole("customer"), handle(async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  if (!validId(bookingId) || !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 || Number(rating) > 5 || !String(comment || "").trim()) {
    return res.status(400).json({ message: "A completed booking, rating from 1 to 5, and comment are required" });
  }
  const booking = await getCollection("bookings").findOne({
    _id: objectId(bookingId), customerId: req.user._id, status: "completed"
  });
  if (!booking) return res.status(400).json({ message: "Only your completed bookings can be reviewed" });
  if (await getCollection("reviews").findOne({ bookingId: booking._id })) {
    return res.status(409).json({ message: "This booking already has a review" });
  }
  const now = new Date();
  const result = await getCollection("reviews").insertOne({
    bookingId: booking._id,
    customerId: req.user._id,
    workerId: booking.workerId,
    rating: Number(rating),
    comment: String(comment).trim(),
    createdAt: now,
    updatedAt: now
  });
  const summary = await getCollection("reviews").aggregate([
    { $match: { workerId: booking.workerId } },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]).toArray();
  if (summary[0]) {
    await getCollection("workers").updateOne(
      { _id: booking.workerId },
      { $set: { ratingSummary: { average: summary[0].average, count: summary[0].count } } }
    );
  }
  res.status(201).json({ message: "Review added successfully", reviewId: result.insertedId });
}));

router.get("/notifications/:userId", requireAuth, handle(async (req, res) => {
  const { userId } = req.params;
  if (!validId(userId)) return res.status(400).json({ message: "Invalid user ID" });
  if (req.user.role !== "admin" && String(req.user._id) !== userId) {
    return res.status(403).json({ message: "You cannot view another user's notifications" });
  }
  res.json(await getCollection("notifications").find({ userId: idFilter(userId) })
    .sort({ createdAt: -1 }).toArray());
}));

router.patch("/notifications/:id/read", requireAuth, handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid notification ID" });
  const result = await getCollection("notifications").updateOne(
    { _id: objectId(id), userId: req.user._id },
    { $set: { isRead: true, readAt: new Date() } }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Notification not found" });
  res.json({ message: "Notification marked as read" });
}));

router.patch("/notifications/read-all", requireAuth, handle(async (req, res) => {
  await getCollection("notifications").updateMany(
    { userId: req.user._id, isRead: { $ne: true } },
    { $set: { isRead: true, readAt: new Date() } }
  );
  res.json({ message: "Notifications marked as read" });
}));

router.get("/subscriptions/user/:userId", requireAuth, handle(async (req, res) => {
  const { userId } = req.params;
  if (!validId(userId)) return res.status(400).json({ message: "Invalid user ID" });
  if (req.user.role !== "admin" && String(req.user._id) !== userId) {
    return res.status(403).json({ message: "You cannot view another user's subscriptions" });
  }
  res.json(await getCollection("subscriptions").find({ userId: idFilter(userId) })
    .sort({ createdAt: -1 }).toArray());
}));

router.post("/subscriptions", requireAuth, requireRole("customer"), handle(async (req, res) => {
  const { packageId } = req.body;
  if (!validId(packageId)) return res.status(400).json({ message: "Valid package ID required" });
  const pkg = await getCollection("packages").findOne({ _id: objectId(packageId), isActive: true });
  if (!pkg) return res.status(404).json({ message: "Package not found" });
  const now = new Date();
  const result = await getCollection("subscriptions").insertOne({
    userId: req.user._id,
    packageId: pkg._id,
    packageSnapshot: {
      name: pkg.name,
      price: pkg.price,
      currency: pkg.currency,
      durationDays: pkg.durationDays,
      benefits: pkg.benefits,
      features: pkg.features
    },
    status: "pending",
    paymentStatus: "pending",
    startDate: null,
    endDate: null,
    autoRenew: false,
    usage: { freeServiceVisitsUsed: 0 },
    createdAt: now,
    updatedAt: now
  });
  res.status(201).json({ message: "Subscription created pending payment", subscriptionId: result.insertedId });
}));

router.patch("/subscriptions/:id/cancel", requireAuth, requireRole("customer"), handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid subscription ID" });
  const result = await getCollection("subscriptions").updateOne(
    { _id: objectId(id), userId: req.user._id, status: { $in: ["pending", "active"] } },
    { $set: { status: "cancelled", updatedAt: new Date() } }
  );
  if (!result.matchedCount) {
    return res.status(404).json({ message: "Subscription not found or cannot be cancelled" });
  }
  res.json({ message: "Subscription cancelled" });
}));

router.get("/complaints/user/:userId", requireAuth, handle(async (req, res) => {
  const { userId } = req.params;
  if (!validId(userId)) return res.status(400).json({ message: "Invalid user ID" });
  if (req.user.role !== "admin" && String(req.user._id) !== userId) {
    return res.status(403).json({ message: "You cannot view another user's complaints" });
  }
  res.json(await getCollection("complaints").find({ customerId: idFilter(userId) })
    .sort({ createdAt: -1 }).toArray());
}));

router.post("/complaints", requireAuth, requireRole("customer"), handle(async (req, res) => {
  const { bookingId, category, description, attachments = [] } = req.body;
  if (!validId(bookingId) || !category || !String(description || "").trim() || !Array.isArray(attachments)) {
    return res.status(400).json({ message: "Booking, category, and complaint details are required" });
  }
  const booking = await getCollection("bookings").findOne({
    _id: objectId(bookingId), customerId: req.user._id
  });
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  const now = new Date();
  const result = await getCollection("complaints").insertOne({
    bookingId: booking._id,
    customerId: req.user._id,
    workerId: booking.workerId,
    category: String(category).trim(),
    description: String(description).trim(),
    attachments,
    status: "submitted",
    resolution: "",
    resolvedBy: null,
    resolvedAt: null,
    createdAt: now,
    updatedAt: now
  });
  res.status(201).json({ message: "Complaint submitted", complaintId: result.insertedId });
}));

router.get("/payments/mine", requireAuth, handle(async (req, res) => {
  const field = req.user.role === "worker" ? "workerId" : "customerId";
  if (req.user.role === "admin") {
    return res.json(await getCollection("payments").find({}).sort({ createdAt: -1 }).toArray());
  }
  let userId = req.user._id;
  if (req.user.role === "worker") {
    const worker = await getCollection("workers").findOne({ userId: idFilter(req.user._id) });
    if (!worker) return res.status(404).json({ message: "Worker profile not found" });
    userId = worker._id;
  }
  res.json(await getCollection("payments").find({ [field]: idFilter(userId) })
    .sort({ createdAt: -1 }).toArray());
}));

router.post("/payments/cash-received", requireAuth, requireRole("worker"), handle(async (req, res) => {
  const { bookingId, amount: rawAmount } = req.body;
  if (!validId(bookingId)) return res.status(400).json({ message: "A valid completed booking is required" });
  const amount = Number(rawAmount);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return res.status(400).json({ message: "Enter the actual cash amount received in PKR" });
  }
  const worker = await getCollection("workers").findOne({ userId: idFilter(req.user._id) });
  if (!worker) return res.status(404).json({ message: "Worker profile not found" });
  const booking = await getCollection("bookings").findOne({
    _id: objectId(bookingId),
    workerId: idFilter(worker._id),
    status: "completed"
  });
  if (!booking) return res.status(404).json({ message: "Completed booking not found for this worker" });

  const payments = getCollection("payments");
  const existingPayments = await payments.find(
    { bookingId: idFilter(booking._id) },
    { projection: { method: 1, status: 1 } }
  ).toArray();
  if (existingPayments.some((payment) => payment.status === "paid")) {
    return res.status(409).json({ message: "This booking already has a paid payment record" });
  }
  if (existingPayments.some((payment) => payment.status === "pending" && payment.method !== "cash")) {
    return res.status(409).json({ message: "A different payment is still pending for this booking" });
  }
  const cashRecords = existingPayments.filter((payment) =>
    payment.method === "cash" && ["pending", "failed"].includes(payment.status)
  );
  if (cashRecords.length > 1) {
    return res.status(409).json({ message: "Multiple cash records exist for this booking; contact support" });
  }

  const now = new Date();
  const cashRecord = cashRecords[0];
  const notification = bookingNotification(
    booking.customerId,
    "payment_successful",
    "Cash payment recorded",
    `The professional marked PKR ${amount.toLocaleString("en-PK")} as received in cash for ${booking.serviceSnapshot?.serviceName || "your service"}.`,
    booking._id,
    now
  );
  let paymentId = cashRecord?._id;
  const recorded = await withTransaction(async (session) => {
    if (cashRecord) {
      const result = await payments.updateOne(
        { _id: cashRecord._id, method: "cash", status: cashRecord.status },
        { $set: { amount, status: "paid", paidAt: now, updatedAt: now } },
        { session }
      );
      if (!result.matchedCount) return false;
    } else {
      const result = await payments.insertOne({
        bookingId: booking._id,
        customerId: booking.customerId,
        workerId: worker._id,
        amount,
        currency: "PKR",
        method: "cash",
        status: "paid",
        paidAt: now,
        createdAt: now,
        updatedAt: now
      }, { session });
      paymentId = result.insertedId;
    }
    await getCollection("notifications").insertOne(notification, { session });
    return true;
  });
  if (!recorded) return res.status(409).json({ message: "This cash payment was already updated" });
  res.status(cashRecord ? 200 : 201).json({ message: "Cash receipt recorded", paymentId });
}));

// Admin management
router.get("/admin/overview", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  const names = ["users", "workers", "bookings", "payments", "complaints"];
  const totals = await Promise.all(names.map((name) => getCollection(name).countDocuments({})));
  const pendingWorkers = await getCollection("workers").countDocuments({ approvalStatus: "pending" });
  const openComplaints = await getCollection("complaints").countDocuments({ status: { $in: ["submitted", "under_review"] } });
  res.json({
    customers: await getCollection("users").countDocuments({ role: "customer" }),
    workers: totals[1],
    bookings: totals[2],
    payments: totals[3],
    complaints: totals[4],
    pendingWorkers,
    openComplaints
  });
}));

router.get("/admin/users", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("users").find({}, { projection: { passwordHash: 0 } })
    .sort({ createdAt: -1 }).toArray());
}));

router.patch("/admin/users/:id/status", requireAuth, requireRole("admin"), handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id) || typeof req.body.isActive !== "boolean") {
    return res.status(400).json({ message: "A user ID and active status are required" });
  }
  const result = await getCollection("users").updateOne(
    { _id: objectId(id) },
    { $set: { isActive: req.body.isActive, updatedAt: new Date() } }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "User not found" });
  res.json({ message: "User status updated" });
}));

router.get("/admin/workers", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("workers").aggregate(workerPipeline({})).toArray());
}));

router.patch("/admin/workers/:id/approval", requireAuth, requireRole("admin"), handle(async (req, res) => {
  const { id } = req.params;
  const { status, rejectionReason = "" } = req.body;
  if (!validId(id) || !["approved", "rejected", "pending"].includes(status)) {
    return res.status(400).json({ message: "Invalid worker ID or approval status" });
  }
  const result = await getCollection("workers").updateOne(
    { _id: objectId(id) },
    { $set: { approvalStatus: status, rejectionReason: String(rejectionReason), updatedAt: new Date() } }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Worker not found" });
  res.json({ message: "Worker approval updated" });
}));

router.get("/admin/complaints", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("complaints").find({}).sort({ createdAt: -1 }).toArray());
}));

router.patch("/admin/complaints/:id/resolve", requireAuth, requireRole("admin"), handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id) || !String(req.body.resolution || "").trim()) {
    return res.status(400).json({ message: "A complaint ID and resolution are required" });
  }
  const now = new Date();
  const result = await getCollection("complaints").updateOne(
    { _id: objectId(id) },
    { $set: { status: "resolved", resolution: String(req.body.resolution).trim(), resolvedBy: req.user._id, resolvedAt: now, updatedAt: now } }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Complaint not found" });
  res.json({ message: "Complaint resolved" });
}));

router.get("/admin/categories", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("categories").find({}).sort({ name: 1 }).toArray());
}));

router.get("/admin/packages", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("packages").find({}).sort({ createdAt: -1 }).toArray());
}));

router.post("/admin/packages", requireAuth, requireRole("admin"), handle(async (req, res) => {
  const { name, slug, description = "", price, currency = "PKR", durationDays, benefits = {}, features = [] } = req.body;
  if (!String(name || "").trim() || !String(slug || "").trim() ||
      !Number.isFinite(Number(price)) || !Number.isFinite(Number(durationDays)) ||
      !benefits || typeof benefits !== "object" || Array.isArray(benefits) || !Array.isArray(features)) {
    return res.status(400).json({ message: "Package name, slug, price, duration, benefits, and features are required" });
  }
  const record = {
    name: String(name).trim(),
    slug: String(slug).trim(),
    description: String(description).trim(),
    price: Number(price),
    currency: String(currency),
    durationDays: Number(durationDays),
    benefits,
    features: features.map((feature) => String(feature).trim()).filter(Boolean),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  const result = await getCollection("packages").insertOne(record);
  res.status(201).json({ ...record, _id: result.insertedId });
}));

router.patch("/admin/packages/:id", requireAuth, requireRole("admin"), handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid package ID" });
  const allowed = ["name", "slug", "description", "price", "currency", "durationDays", "benefits", "features", "isActive"];
  const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined)
    .map((key) => [key, req.body[key]]));
  if (!Object.keys(updates).length) return res.status(400).json({ message: "No package changes provided" });
  updates.updatedAt = new Date();
  const result = await getCollection("packages").updateOne(
    { _id: objectId(id) }, { $set: updates }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Package not found" });
  res.json({ message: "Package updated" });
}));

router.get("/admin/subscriptions", requireAuth, requireRole("admin"), handle(async (_req, res) => {
  res.json(await getCollection("subscriptions").find({}).sort({ createdAt: -1 }).toArray());
}));

router.post("/admin/categories", requireAuth, requireRole("admin"), handle(async (req, res) => {
  const { name, slug, description = "", icon = "", image = "" } = req.body;
  if (!String(name || "").trim() || !String(slug || "").trim()) {
    return res.status(400).json({ message: "Category name and slug are required" });
  }
  const record = {
    name: String(name).trim(),
    slug: String(slug).trim(),
    description: String(description).trim(),
    icon: String(icon),
    image: String(image),
    isActive: true,
    createdAt: new Date()
  };
  const result = await getCollection("categories").insertOne(record);
  res.status(201).json({ ...record, _id: result.insertedId });
}));

router.patch("/admin/categories/:id", requireAuth, requireRole("admin"), handle(async (req, res) => {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ message: "Invalid category ID" });
  const allowed = ["name", "slug", "description", "icon", "image", "isActive"];
  const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined)
    .map((key) => [key, req.body[key]]));
  if (!Object.keys(updates).length) return res.status(400).json({ message: "No category changes provided" });
  const result = await getCollection("categories").updateOne(
    { _id: objectId(id) }, { $set: updates }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Category not found" });
  res.json({ message: "Category updated" });
}));

// Authentication
router.post("/auth/register", handle(async (req, res) => {
  const { fullName, email, phone, password, role = "customer", city = "", address = "" } = req.body;
  if (!fullName || !email || !phone || !password) {
    return res.status(400).json({ message: "Full name, email, phone, and password are required" });
  }
  if (!["customer", "worker"].includes(role)) {
    return res.status(400).json({ message: "Invalid registration role" });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const users = getCollection("users");
  if (await users.findOne({ email: normalizedEmail })) {
    return res.status(409).json({ message: "Email already registered" });
  }
  const now = new Date();
  const user = {
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    phone: String(phone).trim(),
    passwordHash: await bcrypt.hash(password, 10),
    role,
    city: String(city).trim(),
    address: String(address).trim(),
    profileImage: "",
    isActive: true,
    isEmailVerified: false,
    isPhoneVerified: false,
    createdAt: now,
    updatedAt: now
  };
  const result = await users.insertOne(user);
  const token = jwt.sign({ userId: result.insertedId.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.status(201).json({
    message: "Registration successful",
    token,
    user: { id: result.insertedId, fullName: user.fullName, email: user.email, role: user.role }
  });
}));

router.post("/auth/login", handle(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });
  const user = await getCollection("users").findOne({ email: String(email).trim().toLowerCase() });
  if (!user || !user.isActive || !await bcrypt.compare(password, user.passwordHash)) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  const token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({
    message: "Login successful",
    token,
    user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role }
  });
}));

module.exports = router;
