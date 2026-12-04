import bcrypt from 'bcrypt';
const passwoerd = 'kamalesh@123';

async function passwordDemo() {
    const hashedPassword = await bcrypt.hash(passwoerd, 10);
    console.log('Hashed Password:', hashedPassword);

const ismatch=await bcrypt.compare(passwoerd, hashedPassword);
console.log('Password Match:', ismatch);
const isnotmatch=await bcrypt.compare('wrongpassword', hashedPassword);
console.log('Password Match with wrong password:', isnotmatch);


}
passwordDemo();