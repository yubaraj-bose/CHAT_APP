import mongoose from "mongoose"

const connectDB = async () => {
    await mongoose.connect(`${process.env.MONGODB_URI}/CHAT_APP`)
        .then(
            console.log("MongoDb connected successfully"))
}


export default connectDB