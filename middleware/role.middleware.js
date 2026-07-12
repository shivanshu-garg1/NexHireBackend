const authorizeRole = (...role)=>{
    return (req,res,next)=>{
        if(!req.user){
            return res.status(401).json({message:"unauthorezed"})
        }
        console.log(role);
        console.log(req.user.role);
        if(!role.includes(req.user.role)){
            return res.status(401).json({message:"You dont have any access to this"})
        }
        next();
    }
}

export default authorizeRole;