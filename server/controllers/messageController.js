import cloudinary from "../lib/cloudinary.js"
import Message from "../models/Message.js"
import User from "../models/User.js"
import { io, userSocketMap } from "../server.js"





//Get all users except logged in user
export const getUsersForSidebar = async (req, res) => {
    try {
        const userId = req.user._id;
        const filteredUsers = await User
            .find({ _id: { $ne: userId } })
            .select('-password');
        const unseenMessages = {};
        const promises = filteredUsers.map(async (user) => {
            const messages = await Message.find({
                senderId: user._id,
                receiverId: userId,
                seen: false
            });

            if (messages.length > 0) {
                unseenMessages[user._id] = messages.length;
            }
        });

        await Promise.all(promises);
        return res.json({
            success: true,
            filteredUsers,
            unseenMessages
        });
    } catch (error) {
        return res.json({
            success: false,
            message: error.message
        });
    }
};


//Get all messages for selected user

export const getMessages = async (req, res) => {
    try {
        const { id: selectedUserId } = req.params
        const myId = req.user._id
        const messages = await Message.find({
            $or: [
                { senderId: myId, receiverId: selectedUserId },
                { senderId: selectedUserId, receiverId: myId },
            ]
        })
        await Message.updateMany({ senderId: selectedUserId, receiverId: myId }, { seen: true })

        return res.json({ success: true, messages })

    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}

//api to mark message as seen

export const markMessageAsSeen = async (req, res) => {
    try {
        const { id } = req.params
        await Message.findByIdAndUpdate(id, { seen: true })
        return res.json({ success: true })
    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}


//Send message to selected user


export const sendMessage = async (req, res) => {
    try {
        const { text, image } = req.body
        const receiverId = req.params.id
        const senderId = req.user._id
        let imageUrl;
        if (image) {
            const response = await cloudinary.uploader.upload(image)
            imageUrl = response.secure_url
        }
        const newMessage = await Message.create({
            senderId,
            receiverId,
            text,
            image: imageUrl
        })
        //Emit the new message
        const receiverSocketId = userSocketMap[receiverId]
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("newMessage", newMessage)
        }
        return res.json({ success: true, newMessage })
    } catch (error) {
        return res.json({ success: false, message: error.message })
    }
}