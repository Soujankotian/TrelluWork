const mongoose=require("mongoose");


const username= new mongoose.Schema({
    name:String,
    password:String,
    email:String
})
const org=new mongoose.Schema({
    title:String,
    desc:String
})
const usermodels=mongoose.model("usermodels",username)
const orgmodels=mongoose.model("orgmodels",org)
 
module.exports={
    usermodels:usermodels,
    orgmodels:orgmodels
}