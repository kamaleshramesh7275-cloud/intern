import jwt from 'jsonwebtoken';
import { configDotenv } from 'dotenv';

configDotenv();

const user = {
  id: "12345",
  username: "kamalesh",
  email: "kamalesh@example.com"
};

export async function jwtDemo(){
    const token=jwt.sign(
        {
            id:user.id,
            email:user.email
        },
        process.env.JWT_SECRET,{
            expiresIn:'1h'
        }
    )
    console.log(token);
    const decoded=jwt.verify(token,process.env.JWT_SECRET);
    console.log(decoded);

    console.log("User ID:",decoded.id);
    console.log("User Email:",decoded.email);

    try{
        const invalidToken=token="123";
        jwt.verify(invalidToken,process.env.JWT_SECRET);
    } catch (error) {
        console.error("Invalid token");
    }
    return token
}