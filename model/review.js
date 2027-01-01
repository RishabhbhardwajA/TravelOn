const mongoose = require('mongoose');
const { Schema } = mongoose;


const reviewSchema = new Schema({
    verifiedBooking:{type:Schema.Types.ObjectId,ref:"Booking",unique:true,sparse:true},
    comment: String,
    rating:{
        type:Number,
        min:0,
        max:5,
    },
    CreatedAt:{
        type:Date,
        default:Date.now(),
    },
    author:{
        type: Schema.Types.ObjectId,
        ref:"User"
    },
})

module.exports= mongoose.model("Review",reviewSchema)