require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const PDFDocument = require("pdfkit");
const db = require("./db");
const { auth, admin, SECRET } = require("./auth");
const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" })); 
// Persistent upload storage for production (Render).
// Keep the existing uploads folder for local development.
const dataDir = path.resolve(
  process.env.DATA_DIR || path.join(__dirname, "data")
);

const uploadDir = process.env.DATA_DIR
  ? path.join(dataDir, "uploads")
  : path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.use("/uploads", express.static(uploadDir));
const storage = multer.diskStorage({
 destination: (_, __, cb) => cb(null, uploadDir),
 filename: (_, file, cb) => cb(null, Date.now() + "-" + file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_"))
});
const upload = multer({ storage, limits: { fileSize: 4 * 1024 * 1024 }, fileFilter: (_, file, cb) => {
 if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) cb(null, true); else cb(new Error("Only JPG, PNG or WEBP images are allowed."));
}});

function normalizeWhatsAppNumber(value) {
 let n=String(value||"").replace(/\D/g,"");
 if(n.startsWith("0"))n=n.slice(1);
 if(n.length===10)n="91"+n;
 return n;
}
function createInvoicePdf(order, items) {
 return new Promise((resolve,reject)=>{
  const doc=new PDFDocument({size:"A4",margin:48}); const chunks=[];
  doc.on("data",c=>chunks.push(c)); doc.on("end",()=>resolve(Buffer.concat(chunks))); doc.on("error",reject);
  doc.fontSize(23).fillColor("#8f1047").text("SONA ACCESSORIES",{align:"center"});
  doc.moveDown(.25).fontSize(10).fillColor("#555").text("ORDER INVOICE",{align:"center",characterSpacing:2});
  doc.moveDown(1.5).fontSize(11).fillColor("#222").text(`Invoice / Order: ${order.order_code}`);
  doc.text(`Date: ${new Date().toLocaleDateString("en-IN")}`);
  doc.moveDown().fontSize(12).fillColor("#8f1047").text("BILL TO");
  doc.fontSize(10).fillColor("#222").text(order.customer_name).text(order.phone).text(order.email).text(`${order.address}, ${order.city}, ${order.state} - ${order.pincode}`);
  doc.moveDown(1.2); const y=doc.y;
  doc.rect(48,y,499,24).fill("#f8e1eb");
  doc.fillColor("#57102f").fontSize(9).text("ITEM",56,y+8,{width:235}).text("QTY",300,y+8,{width:45,align:"right"}).text("PRICE",355,y+8,{width:85,align:"right"}).text("AMOUNT",445,y+8,{width:95,align:"right"});
  let rowY=y+34;
  for(const item of items){
   doc.fillColor("#222").fontSize(9).text(item.product_name,56,rowY,{width:235});
   doc.text(String(item.quantity),300,rowY,{width:45,align:"right"});
   doc.text(`Rs. ${Number(item.price).toFixed(2)}`,355,rowY,{width:85,align:"right"});
   doc.text(`Rs. ${(Number(item.price)*Number(item.quantity)).toFixed(2)}`,445,rowY,{width:95,align:"right"});
   rowY+=25; if(rowY>700){doc.addPage();rowY=60;}
   doc.moveTo(48,rowY-8).lineTo(547,rowY-8).strokeColor("#ead5de").stroke();
  }
  rowY+=8;
  doc.fontSize(10).fillColor("#333").text(`Subtotal: Rs. ${Number(order.subtotal).toFixed(2)}`,350,rowY,{width:197,align:"right"}); rowY+=18;
  doc.text(`Shipping: ${Number(order.shipping)===0?"FREE":"Rs. "+Number(order.shipping).toFixed(2)}`,350,rowY,{width:197,align:"right"}); rowY+=22;
  doc.fontSize(13).fillColor("#8f1047").text(`TOTAL: Rs. ${Number(order.total).toFixed(2)}`,340,rowY,{width:207,align:"right"});
  doc.moveDown(3).fontSize(9).fillColor("#666").text("Thank you for shopping with Sona Accessories.",{align:"center"});
  doc.text("Please keep this invoice for your records.",{align:"center"}); doc.end();
 });
}
async function sendWhatsAppTemplate(to, templateName, components) {
 const phoneId=process.env.WHATSAPP_PHONE_NUMBER_ID, token=process.env.WHATSAPP_ACCESS_TOKEN;
 if(!phoneId||!token||!to||!templateName) return {skipped:true};
 const version=process.env.WHATSAPP_API_VERSION||"v27.0";
 const response=await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`,{
  method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},
  body:JSON.stringify({messaging_product:"whatsapp",to:normalizeWhatsAppNumber(to),type:"template",template:{name:templateName,language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE||"en_US"},components}})
 });
 const data=await response.json().catch(()=>({}));
 if(!response.ok) throw new Error(data.error?.message||`WhatsApp API returned ${response.status}`);
 return data;
}
async function sendWhatsAppInvoice(order, items) {
 const customerTemplate=process.env.WHATSAPP_CUSTOMER_TEMPLATE||"sona_order_invoice";
 const adminTemplate=process.env.WHATSAPP_ADMIN_TEMPLATE||"sona_new_order_admin";
 const phoneId=process.env.WHATSAPP_PHONE_NUMBER_ID, token=process.env.WHATSAPP_ACCESS_TOKEN;
 if(!phoneId||!token){console.warn("WhatsApp notifications skipped: configure WhatsApp Cloud API credentials in server .env");return;}
 const version=process.env.WHATSAPP_API_VERSION||"v27.0";
 // Customer invoice delivery is attempted independently from the admin alert.
 try {
  const pdf=await createInvoicePdf(order,items);
  const form=new FormData(); form.append("messaging_product","whatsapp"); form.append("type","application/pdf");
  form.append("file",new Blob([pdf],{type:"application/pdf"}),`${order.order_code}-invoice.pdf`);
  const upload=await fetch(`https://graph.facebook.com/${version}/${phoneId}/media`,{method:"POST",headers:{Authorization:`Bearer ${token}`},body:form});
  const media=await upload.json().catch(()=>({}));
  if(!upload.ok||!media.id) throw new Error(media.error?.message||"Unable to upload invoice PDF to WhatsApp.");
  await sendWhatsAppTemplate(order.phone,customerTemplate,[
   {type:"header",parameters:[{type:"document",document:{id:media.id,filename:`${order.order_code}-invoice.pdf`}}]},
   {type:"body",parameters:[{type:"text",text:order.order_code},{type:"text",text:order.customer_name},{type:"text",text:`Rs. ${Number(order.total).toFixed(2)}`}]}
  ]);
  console.log(`Customer WhatsApp invoice submitted for ${order.order_code}`);
 } catch(error) { console.error(`Customer WhatsApp invoice failed for ${order.order_code}:`,error.message); }
 const adminNumber=process.env.WHATSAPP_ADMIN_NUMBER;
 if(adminNumber) {
  try {
   await sendWhatsAppTemplate(adminNumber,adminTemplate,[{type:"body",parameters:[
    {type:"text",text:order.order_code},{type:"text",text:order.customer_name},{type:"text",text:order.phone},{type:"text",text:`Rs. ${Number(order.total).toFixed(2)}`}
   ]}]);
   console.log(`Admin WhatsApp alert submitted for ${order.order_code}`);
  } catch(error) { console.error(`Admin WhatsApp alert failed for ${order.order_code}:`,error.message); }
 }
}

const sign = user => jwt.sign({ id:user.id, name:user.name, email:user.email, role:user.role }, SECRET, { expiresIn:"7d" });

const adminEmail = process.env.ADMIN_EMAIL || "admin@sonaaccessories.in";
const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";
if (!db.prepare("SELECT id FROM users WHERE email=?").get(adminEmail)) {
 db.prepare("INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)").run("Sona Admin", adminEmail, bcrypt.hashSync(adminPassword, 10), "admin");
}

app.get("/api/health", (_,res)=>res.json({ok:true, name:"Sona Accessories API"}));
app.post("/api/auth/register", (req,res)=>{
 const {name,email,password,phone=""}=req.body||{};
 if(!name||!email||!password||password.length<8) return res.status(400).json({message:"Name, email and a password of at least 8 characters are required."});
 try {
  const info=db.prepare("INSERT INTO users(name,email,phone,password) VALUES(?,?,?,?)").run(name.trim(),email.toLowerCase(),phone,bcrypt.hashSync(password,10));
  const user=db.prepare("SELECT id,name,email,phone,role FROM users WHERE id=?").get(info.lastInsertRowid);
  db.prepare("INSERT INTO customer_profiles(email,name,phone,user_id) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name,phone=excluded.phone,user_id=excluded.user_id,updated_at=CURRENT_TIMESTAMP").run(user.email,user.name,user.phone||"",user.id);
  res.json({token:sign(user),user});
 } catch { res.status(409).json({message:"An account with this email already exists."}); }
});
app.post("/api/auth/login",(req,res)=>{
 const {email,password}=req.body||{};
 const user=db.prepare("SELECT * FROM users WHERE email=?").get((email||"").toLowerCase());
 if(!user||!bcrypt.compareSync(password||"",user.password)) return res.status(401).json({message:"Incorrect email or password."});
 res.json({token:sign(user),user:{id:user.id,name:user.name,email:user.email,phone:user.phone,role:user.role}});
});
app.get("/api/auth/me",auth,(req,res)=>{
 const user=db.prepare("SELECT id,name,email,phone,role FROM users WHERE id=?").get(req.user.id);
 res.json({user});
});

function withProductImages(row){ if(!row)return row; let images=[];try{images=JSON.parse(row.images||"[]")}catch{} return {...row,images:Array.isArray(images)?images:[]}; }
app.get("/api/site-content",(_,res)=>{ const rows=db.prepare("SELECT content_key,content_value FROM site_content").all(); const content={}; rows.forEach(r=>content[r.content_key]=r.content_value); res.json(content); });
app.get("/api/products",(req,res)=>{
 const {category,search,sort,featured}=req.query;
 let sql="SELECT * FROM products WHERE active=1"; const args=[];
 if(category){sql+=" AND category=?";args.push(category);}
 if(search){sql+=" AND (name LIKE ? OR description LIKE ?)";args.push(`%${search}%`,`%${search}%`);}
 if(featured==="true") sql+=" AND featured=1";
 if(sort==="price-low") sql+=" ORDER BY price ASC"; else if(sort==="price-high") sql+=" ORDER BY price DESC";
 else if(sort==="popular") sql+=" ORDER BY featured DESC, stock DESC"; else sql+=" ORDER BY created_at DESC";
 res.json(db.prepare(sql).all(...args).map(withProductImages));
});
app.get("/api/products/:id",(req,res)=>{
 const p=db.prepare("SELECT * FROM products WHERE id=? AND active=1").get(req.params.id);
 if(!p)return res.status(404).json({message:"Product not found."});
 const reviews=db.prepare("SELECT * FROM reviews WHERE product_id=? ORDER BY created_at DESC").all(p.id);
 res.json({...withProductImages(p),reviews});
});
app.get("/api/categories",(_,res)=>res.json(db.prepare("SELECT category,COUNT(*) AS count FROM products WHERE active=1 GROUP BY category ORDER BY category").all()));

// Customer address book: Home, Work and Other delivery addresses.
app.get("/api/addresses",auth,(req,res)=>{
 res.json(db.prepare("SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC, id DESC").all(req.user.id));
});
app.post("/api/addresses",auth,(req,res)=>{
 const b=req.body||{}, label=["Home","Work","Other"].includes(b.label)?b.label:"Other";
 const required=["recipient_name","phone","address","city","state","pincode"];
 if(required.some(k=>!String(b[k]||"").trim()))return res.status(400).json({message:"Complete every address field."});
 const makeDefault=Number(b.is_default)===1;
 const tx=db.transaction(()=>{
  if(makeDefault)db.prepare("UPDATE addresses SET is_default=0 WHERE user_id=?").run(req.user.id);
  const info=db.prepare("INSERT INTO addresses(user_id,label,recipient_name,phone,address,city,state,pincode,is_default) VALUES(?,?,?,?,?,?,?,?,?)")
   .run(req.user.id,label,b.recipient_name.trim(),b.phone.trim(),b.address.trim(),b.city.trim(),b.state.trim(),b.pincode.trim(),makeDefault?1:0);
  return info.lastInsertRowid;
 });
 const id=tx();res.status(201).json(db.prepare("SELECT * FROM addresses WHERE id=?").get(id));
});
app.delete("/api/addresses/:id",auth,(req,res)=>{
 const info=db.prepare("DELETE FROM addresses WHERE id=? AND user_id=?").run(req.params.id,req.user.id);
 if(!info.changes)return res.status(404).json({message:"Address not found."});
 res.json({message:"Address removed."});
});
app.patch("/api/addresses/:id/default",auth,(req,res)=>{
 const row=db.prepare("SELECT id FROM addresses WHERE id=? AND user_id=?").get(req.params.id,req.user.id);
 if(!row)return res.status(404).json({message:"Address not found."});
 const tx=db.transaction(()=>{db.prepare("UPDATE addresses SET is_default=0 WHERE user_id=?").run(req.user.id);db.prepare("UPDATE addresses SET is_default=1 WHERE id=?").run(row.id)});
 tx();res.json({message:"Default address updated."});
});

app.post("/api/orders", auth, (req,res)=>{
 const {customer={},items=[],paymentMethod="UPI",paymentProof=""}=req.body||{};
 const required=["name","email","phone","address","city","state","pincode"];
 if(required.some(k=>!customer[k])||!items.length)return res.status(400).json({message:"Please complete all delivery details and add at least one item."});
 const ids=items.map(x=>Number(x.id));
 const products=db.prepare(`SELECT * FROM products WHERE active=1 AND id IN (${ids.map(()=>"?").join(",")})`).all(...ids);
 if(products.length!==new Set(ids).size)return res.status(400).json({message:"One or more products are unavailable."});
 let subtotal=0, clean=[];
 for(const item of items){
  const p=products.find(x=>x.id===Number(item.id)), qty=Math.max(1,Math.min(10,Number(item.quantity)||1));
  if(!p||p.stock<qty)return res.status(400).json({message:`Insufficient stock for ${p?.name||"a product"}.`});
  subtotal+=p.price*qty; clean.push({p,qty});
 }
 const shipping=subtotal>=1999?0:79, total=subtotal+shipping;
 const code="SONA-"+Date.now().toString().slice(-8);
 const create=db.transaction(()=>{
  const info=db.prepare(`INSERT INTO orders(order_code,user_id,customer_name,email,phone,address,city,state,pincode,subtotal,shipping,total,payment_method,payment_proof)
   VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(code,req.user?.id||null,customer.name,customer.email,customer.phone,customer.address,customer.city,customer.state,customer.pincode,subtotal,shipping,total,paymentMethod,paymentProof);
  db.prepare("INSERT INTO customer_profiles(email,name,phone,user_id) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name,phone=excluded.phone,user_id=COALESCE(excluded.user_id,customer_profiles.user_id),updated_at=CURRENT_TIMESTAMP")
   .run(String(customer.email).toLowerCase(),customer.name,customer.phone,req.user?.id||null);
  for(const {p,qty} of clean){
   db.prepare("INSERT INTO order_items(order_id,product_id,product_name,price,quantity) VALUES(?,?,?,?,?)").run(info.lastInsertRowid,p.id,p.name,p.price,qty);
   db.prepare("UPDATE products SET stock=stock-? WHERE id=?").run(qty,p.id);
  }
  return info.lastInsertRowid;
 });
 const id=create();
 const order=db.prepare("SELECT * FROM orders WHERE id=?").get(id);
 const orderItems=db.prepare("SELECT * FROM order_items WHERE order_id=?").all(id);
 // Notification failures never undo a successfully saved order.
 sendWhatsAppInvoice(order,orderItems);
 res.status(201).json({message:"Order placed successfully.",orderId:id,orderCode:code,total,whatsappNotificationsConfigured:!!(process.env.WHATSAPP_PHONE_NUMBER_ID&&process.env.WHATSAPP_ACCESS_TOKEN)});
});
app.get("/api/orders/mine",auth,(req,res)=>{
 const orders=db.prepare("SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC").all(req.user.id);
 res.json(orders.map(o=>({...o,items:db.prepare("SELECT * FROM order_items WHERE order_id=?").all(o.id),return_request:db.prepare("SELECT id,reason,status,admin_note,created_at,updated_at FROM order_returns WHERE order_id=? AND user_id=? ORDER BY id DESC LIMIT 1").get(o.id,req.user.id)||null})));
});
app.get("/api/orders/track/:code",(req,res)=>{
 const o=db.prepare("SELECT order_code,order_status,payment_status,created_at FROM orders WHERE order_code=?").get(req.params.code);
 if(!o)return res.status(404).json({message:"We couldn't find that order. Check the order ID and try again."});
 res.json(o);
});
// Customer returns: eligible for delivered orders within the store's configured return window.
app.post("/api/orders/:id/return",auth,(req,res)=>{
 const reason=String(req.body?.reason||"").trim();
 if(reason.length<5)return res.status(400).json({message:"Please provide a return reason (at least 5 characters)."});
 const order=db.prepare("SELECT * FROM orders WHERE id=? AND user_id=?").get(req.params.id,req.user.id);
 if(!order)return res.status(404).json({message:"Order not found in your account."});
 if(order.order_status!=="Delivered")return res.status(400).json({message:"A return can be requested after the order is marked Delivered."});
 const days=Number(process.env.RETURN_WINDOW_DAYS||7);
 const age=(Date.now()-new Date(order.created_at.replace(" ","T")+"Z").getTime())/86400000;
 if(age>days)return res.status(400).json({message:`The ${days}-day return request period has ended.`});
 const existing=db.prepare("SELECT id,status FROM order_returns WHERE order_id=? AND user_id=? AND status NOT IN ('Rejected','Completed')").get(order.id,req.user.id);
 if(existing)return res.status(409).json({message:"A return request already exists for this order."});
 const info=db.prepare("INSERT INTO order_returns(order_id,user_id,reason) VALUES(?,?,?)").run(order.id,req.user.id,reason);
 res.status(201).json({message:"Your return request has been submitted.",returnId:info.lastInsertRowid,status:"Requested"});
});
app.get("/api/admin/returns",auth,admin,(_,res)=>{
 const rows=db.prepare(`SELECT r.*,o.order_code,o.customer_name,o.phone,o.total FROM order_returns r JOIN orders o ON o.id=r.order_id ORDER BY r.created_at DESC`).all();
 res.json(rows);
});
app.patch("/api/admin/returns/:id",auth,admin,(req,res)=>{
 const {status,adminNote=""}=req.body||{}; const allowed=["Requested","Approved","Rejected","Completed"];
 if(!allowed.includes(status))return res.status(400).json({message:"Invalid return status."});
 const info=db.prepare("UPDATE order_returns SET status=?,admin_note=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(status,String(adminNote).slice(0,500),req.params.id);
 if(!info.changes)return res.status(404).json({message:"Return request not found."});
 res.json({message:"Return request updated."});
});

app.get("/api/reviews/recent",(req,res)=>{
 const rows=db.prepare(`SELECT r.id,r.user_name,r.rating,r.comment,r.created_at,p.name AS product_name FROM reviews r JOIN products p ON p.id=r.product_id WHERE r.approved=1 AND TRIM(COALESCE(r.comment,''))<>'' ORDER BY r.created_at DESC LIMIT 12`).all();
 res.json(rows);
});

app.post("/api/reviews",auth,(req,res)=>{
 const {productId,rating,comment=""}=req.body||{};
 if(!productId||rating<1||rating>5)return res.status(400).json({message:"Choose a rating from 1 to 5."});
 db.prepare("INSERT INTO reviews(product_id,user_name,rating,comment,approved) VALUES(?,?,?,?,0)").run(productId,req.user.name,rating,String(comment).trim().slice(0,800));
 res.json({message:"Thank you! Your review has been submitted and will appear after admin approval."});
});

app.get("/api/admin/reviews",auth,admin,(req,res)=>{
 const rows=db.prepare(`SELECT r.id,r.product_id,r.user_name,r.rating,r.comment,r.approved,r.created_at,p.name AS product_name
  FROM reviews r LEFT JOIN products p ON p.id=r.product_id ORDER BY r.created_at DESC`).all();
 res.json(rows);
});
app.patch("/api/admin/reviews/:id",auth,admin,(req,res)=>{
 const approved=req.body?.approved;
 if(![true,false,0,1].includes(approved))return res.status(400).json({message:"Choose whether to approve or hide this review."});
 const info=db.prepare("UPDATE reviews SET approved=? WHERE id=?").run(approved?1:0,req.params.id);
 if(!info.changes)return res.status(404).json({message:"Review not found."});
 res.json({message:approved?"Review approved and published.":"Review hidden from the storefront."});
});
app.delete("/api/admin/reviews/:id",auth,admin,(req,res)=>{
 const info=db.prepare("DELETE FROM reviews WHERE id=?").run(req.params.id);
 if(!info.changes)return res.status(404).json({message:"Review not found."});
 res.json({message:"Review deleted."});
});

app.post("/api/upload/payment-proof",upload.single("proof"),(req,res)=>{
 if(!req.file)return res.status(400).json({message:"Choose a payment screenshot first."});
 res.json({url:"/uploads/"+req.file.filename});
});

app.get("/api/admin/summary",auth,admin,(_,res)=>{
 const orders=db.prepare("SELECT COUNT(*) n FROM orders").get().n;
 const revenue=db.prepare("SELECT COALESCE(SUM(total),0) n FROM orders WHERE payment_status='Verified'").get().n;
 const pending=db.prepare("SELECT COUNT(*) n FROM orders WHERE order_status IN ('Placed','Processing')").get().n;
 const customers=db.prepare("SELECT COUNT(*) n FROM users WHERE role='customer'").get().n;
 const products=db.prepare("SELECT COUNT(*) n FROM products WHERE active=1").get().n;
 const lowStock=db.prepare("SELECT COUNT(*) n FROM products WHERE active=1 AND stock<=5").get().n;
 const recent=db.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 8").all();
 const sales=db.prepare("SELECT substr(created_at,1,10) day, SUM(total) total FROM orders GROUP BY day ORDER BY day DESC LIMIT 7").all().reverse();
 res.json({orders,revenue,pending,customers,products,lowStock,recent,sales});
});
app.get("/api/admin/orders",auth,admin,(req,res)=>{
 const rows=db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
 res.json(rows.map(o=>({...o,items:db.prepare("SELECT * FROM order_items WHERE order_id=?").all(o.id)})));
});
app.patch("/api/admin/orders/:id",auth,admin,(req,res)=>{
 const {orderStatus,paymentStatus}=req.body||{};
 const allowedOrder=["Placed","Processing","Shipped","Delivered","Cancelled"];
 const allowedPayment=["Pending","Verified","Rejected","Refunded"];
 if(orderStatus&&!allowedOrder.includes(orderStatus))return res.status(400).json({message:"Invalid order status."});
 if(paymentStatus&&!allowedPayment.includes(paymentStatus))return res.status(400).json({message:"Invalid payment status."});
 const o=db.prepare("SELECT id FROM orders WHERE id=?").get(req.params.id);
 if(!o)return res.status(404).json({message:"Order not found."});
 if(orderStatus)db.prepare("UPDATE orders SET order_status=? WHERE id=?").run(orderStatus,o.id);
 if(paymentStatus)db.prepare("UPDATE orders SET payment_status=? WHERE id=?").run(paymentStatus,o.id);
 res.json({message:"Order updated."});
});
app.get("/api/admin/site-content",auth,admin,(_,res)=>{ const rows=db.prepare("SELECT content_key,content_value FROM site_content").all();const content={};rows.forEach(r=>content[r.content_key]=r.content_value);res.json(content); });
app.put("/api/admin/site-content",auth,admin,upload.any(),(req,res)=>{
 const allowed=["category_women","category_men","category_hamper","category_kits","promo_main","promo_offer","promo_new_arrivals","hero_promo_1","hero_promo_2","hero_promo_3"];
 const updates={...(req.body||{})};
 for(const file of (req.files||[])){ if(allowed.includes(file.fieldname)) updates[file.fieldname]="/uploads/"+file.filename; }
 const save=db.prepare("INSERT INTO site_content(content_key,content_value) VALUES(?,?) ON CONFLICT(content_key) DO UPDATE SET content_value=excluded.content_value");
 const tx=db.transaction(()=>Object.entries(updates).forEach(([k,v])=>{if(allowed.includes(k))save.run(k,String(v||""))}));tx();res.json({message:"Store images updated successfully."});
});
app.get("/api/admin/products",auth,admin,(_,res)=>res.json(db.prepare("SELECT * FROM products ORDER BY id DESC").all().map(withProductImages)));
app.post("/api/admin/products",auth,admin,upload.array("images",8),(req,res)=>{
 const {name,category,collection="Women",description="",price,compare_price=0,stock=0,featured=0}=req.body||{};
 if(!name||!category||Number(price)<=0)return res.status(400).json({message:"Product name, category and a valid price are required."});
 const images=(req.files||[]).map(f=>"/uploads/"+f.filename);const image=images[0]||req.body.image||"";
 const info=db.prepare("INSERT INTO products(name,category,collection,description,price,compare_price,stock,image,images,featured) VALUES(?,?,?,?,?,?,?,?,?,?)").run(name,category,collection,description,Number(price),Number(compare_price),Number(stock),image,JSON.stringify(images),Number(featured));
 res.status(201).json({id:info.lastInsertRowid,message:"Product created."});
});
app.put("/api/admin/products/:id",auth,admin,upload.array("images",8),(req,res)=>{
 const p=db.prepare("SELECT * FROM products WHERE id=?").get(req.params.id);
 if(!p)return res.status(404).json({message:"Product not found."});
 const b=req.body, uploaded=(req.files||[]).map(f=>"/uploads/"+f.filename);let images=uploaded.length?uploaded:(()=>{try{return JSON.parse(p.images||"[]")}catch{return []}})();
 const image=uploaded[0]||b.image||p.image;
 db.prepare("UPDATE products SET name=?,category=?,collection=?,description=?,price=?,compare_price=?,stock=?,image=?,images=?,featured=?,active=? WHERE id=?")
 .run(b.name||p.name,b.category||p.category,b.collection||p.collection,b.description??p.description,Number(b.price??p.price),Number(b.compare_price??p.compare_price),Number(b.stock??p.stock),image,JSON.stringify(images),Number(b.featured??p.featured),Number(b.active??p.active),p.id);
 res.json({message:"Product updated."});
});
app.delete("/api/admin/products/:id",auth,admin,(req,res)=>{
 db.prepare("UPDATE products SET active=0 WHERE id=?").run(req.params.id);res.json({message:"Product archived."});
});
app.get("/api/admin/customers",auth,admin,(_,res)=>{
 const rows=db.prepare("SELECT c.id,c.name,c.email,c.phone,c.created_at,COUNT(o.id) order_count,COALESCE(SUM(CASE WHEN o.payment_status='Verified' THEN o.total ELSE 0 END),0) lifetime_value,MAX(o.created_at) last_order FROM customer_profiles c LEFT JOIN orders o ON lower(o.email)=lower(c.email) GROUP BY c.id ORDER BY c.created_at DESC").all();
 res.json(rows);
});
app.get("/api/admin/customers/:id",auth,admin,(req,res)=>{
 const customer=db.prepare("SELECT * FROM customer_profiles WHERE id=?").get(req.params.id);
 if(!customer)return res.status(404).json({message:"Customer not found."});
 const orders=db.prepare("SELECT * FROM orders WHERE lower(email)=lower(?) ORDER BY created_at DESC").all(customer.email)
  .map(o=>({...o,items:db.prepare("SELECT * FROM order_items WHERE order_id=?").all(o.id)}));
 const addresses=customer.user_id?db.prepare("SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC,id DESC").all(customer.user_id):[];
 res.json({customer,orders,addresses});
});
// Serve the React frontend in production.
const frontendDir = path.join(__dirname, "../dist");

if (process.env.NODE_ENV === "production") {
  app.use(express.static(frontendDir));

  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path.startsWith("/uploads/")) {
      return next();
    }

    res.sendFile(path.join(frontendDir, "index.html"));
  });
}
app.use((err,req,res,next)=>{console.error(err);res.status(400).json({message:err.message||"Something went wrong."});});
const PORT=process.env.PORT||5000;
app.listen(PORT,()=>console.log(`Sona Accessories API running at http://localhost:${PORT}`));
