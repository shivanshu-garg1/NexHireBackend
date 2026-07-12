import Redis from "ioredis"


const redis = new Redis({
    url:"redis://default:password@localhost:6379"
});

redis.on("connect",()=>{
    console.log("Redis connected");
});

redis.on("Error",(error)=>{
    console.log(error," Redis Uncaught error occur");
});

export default redis;    