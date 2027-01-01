const express = require("express");
const router = express.Router();
const wrapAsync = require("../error/wrapAsync.js");
const { isLoggedIn, isOwner, validateListing, normalizeListing } = require("../middleware.js");

// Controller Imports
const {
    listingsRoute,
    listingsAPI,
    newListing,
    createListing,
    editRoute,
    updateRoute,
    showListings,
    deleteRoute,
    toggleWishlist,
    getWishlist
} = require("../controller/listings.js");

const multer = require('multer');
const { storage } = require("../cloudinary.js");
const upload = multer({storage,limits:{fileSize:5*1024*1024},fileFilter:(req,file,cb)=>cb(null,["image/jpeg","image/png","image/webp"].includes(file.mimetype))});


// ---------------------------------------------
// 1. INDEX & CREATE ROUTE (Sabse Upar)
// ---------------------------------------------
router.route("/")
    .get(wrapAsync(listingsRoute))
    .post(
        isLoggedIn,
        upload.array('listing[image]',12),
        normalizeListing,
        validateListing,
        wrapAsync(createListing)
    );

// API route for infinite scroll
router.get("/api", wrapAsync(listingsAPI));

// Wishlist routes
router.get("/wishlist", isLoggedIn, wrapAsync(getWishlist));
router.post("/:id/wishlist", isLoggedIn, wrapAsync(toggleWishlist));

// ---------------------------------------------
// 2. NEW ROUTE (CRITICAL: Ye /:id se PEHLE aana chahiye)
// ---------------------------------------------
router.get("/new", isLoggedIn, newListing);

// ---------------------------------------------
// 3. ID BASED ROUTES (Sabse Neeche)
// (Show, Update, Delete, Edit)
// ---------------------------------------------

router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(editRoute));

router.route("/:id")
    .get(wrapAsync(showListings)) // Show route
    .put(
        isLoggedIn,
        isOwner,
        upload.array('listing[image]',12),
        normalizeListing,
        validateListing,
        wrapAsync(updateRoute)
    )
    .delete(isLoggedIn, isOwner, wrapAsync(deleteRoute));

module.exports = router;