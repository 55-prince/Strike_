const mongoose = require('mongoose');
const {Schema} = mongoose;

const userSchema = new Schema({
    firstName:{
        type: String,
        required: true,
        minLength:3,
        maxLength:20
    },
    lastName:{
        type:String,
        minLength:3,
        maxLength:20,
    },
    emailId:{
        type:String,
        required:true,
        unique:true,
        trim: true,
        lowercase:true,
        immutable: true,
    },
    age:{
        type:Number,
        min:6,
        max:80,
    },
    role:{
        type:String,
        enum:['user','admin'],
        default: 'user'
    },
    problemSolved:{
        type:[{
            type:Schema.Types.ObjectId,
            ref:'problem'
        }],
        default: []
    },
    password:{
        type:String,
        required: true
    },
    username: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true,
        minlength: 3,
        maxlength: 24,
        match: /^[a-z0-9_]+$/
    },

    avatarUrl: {
        type: String,
        default: ""
    },

    bio: {
        type: String,
        maxlength: 280,
        default: ""
    },

    location: {
        type: String,
        default: ""
    },

    githubUrl: {
        type: String,
        default: ""
    },

    websiteUrl: {
        type: String,
        default: ""
    },

    profileVisibility: {
        type: String,
        enum: ['public', 'private'],
        default: 'public'
    }
},{
    timestamps:true
});

userSchema.post('findOneAndDelete', async function (userInfo) {
    if (userInfo) {
      const SubmissionModel = mongoose.models.submission || require('./submission');
      const UserProfileModel = mongoose.models.userProfile || require('./userProfile');
      await Promise.all([
        SubmissionModel.deleteMany({ userId: userInfo._id }),
        UserProfileModel.deleteOne({ userId: userInfo._id })
      ]);
    }
});


const User = mongoose.model("user",userSchema);

module.exports = User;
