import React,{useEffect,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Routes,Route,Link,NavLink,useNavigate,useParams} from "react-router-dom";
import {ShoppingBag,Heart,User,Menu,Plus,Minus,Trash2,Star,Truck,ShieldCheck,RefreshCw,Package,LayoutDashboard,Boxes,Users,ClipboardList,LogOut,ArrowRight,CheckCircle,Clock,Upload,ChartNoAxesCombined,Instagram,ChevronDown} from "lucide-react";
import {api,money} from "./api";

const fallback="https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=900";
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const save=(key,val)=>localStorage.setItem(key,JSON.stringify(val));
function useStore(){
 const [cart,setCart]=useState(()=>read("sona_cart",[])),[wish,setWish]=useState(()=>read("sona_wish",[]));
 useEffect(()=>save("sona_cart",cart),[cart]);useEffect(()=>save("sona_wish",wish),[wish]);
 const add=(p,qty=1)=>setCart(old=>{const found=old.find(x=>x.id===p.id);return found?old.map(x=>x.id===p.id?{...x,quantity:Math.min(10,x.quantity+qty)}:x):[...old,{...p,quantity:qty}]});
 const change=(id,quantity)=>setCart(old=>old.map(x=>x.id===id?{...x,quantity:Math.max(1,Math.min(10,quantity))}:x));
 const remove=id=>setCart(old=>old.filter(x=>x.id!==id));
 const toggle=p=>setWish(old=>old.some(x=>x.id===p.id)?old.filter(x=>x.id!==p.id):[...old,p]);
 return {cart,wish,add,change,remove,toggle,setCart};
}
const StoreContext=React.createContext(null);
function useStoreCtx(){return React.useContext(StoreContext)}
function App(){
 const store=useStore(),[user,setUser]=useState(()=>read("sona_user",null));
 useEffect(()=>{if(localStorage.getItem("sona_token"))api("/auth/me").then(x=>{setUser(x.user);save("sona_user",x.user)}).catch(()=>{localStorage.removeItem("sona_token");localStorage.removeItem("sona_user");setUser(null)})},[]);
 const login=(data)=>{localStorage.setItem("sona_token",data.token);save("sona_user",data.user);setUser(data.user)};
 const logout=()=>{localStorage.removeItem("sona_token");localStorage.removeItem("sona_user");setUser(null)};
 return <StoreContext.Provider value={{...store,user,login,logout}}>
 <Routes>
  <Route path="/admin/*" element={<AdminGate/>}/>
  <Route path="*" element={<><Header/><Routes>
   <Route path="/" element={<Home/>}/><Route path="/shop" element={<Shop/>}/><Route path="/product/:id" element={<Product/>}/>
   <Route path="/cart" element={<Cart/>}/><Route path="/checkout" element={<Checkout/>}/><Route path="/login" element={<AuthPage/>}/>
   <Route path="/wishlist" element={<Wishlist/>}/><Route path="/track" element={<Track/>}/><Route path="/account" element={<Account/>}/>
   <Route path="/about" element={<Info title="Our Story" text="ShopWithSona brings together elegant, occasion-ready imitation jewellery with thoughtful service and accessible prices."/>}/>
   <Route path="/contact" element={<Info title="Contact Us" text="We would love to help. Phone: +91 87785 84743 · Instagram: @sona_accessorie"/>}/>
   <Route path="*" element={<Info title="Page not found" text="The page you are looking for is not available."/>}/>
  </Routes><Footer/></>}
  />
 </Routes><SocialFloaters/></StoreContext.Provider>
}
function Header(){
 const {cart,wish,user}=useStoreCtx();const [open,setOpen]=useState(false);
 return <><div className="announcement">✨ Free shipping on orders above ₹1,999 ✨</div><header className="header"><Link to="/" className="brand brand-image"><img src="/shopwithsona-mark.jpg" alt="ShopWithSona logo"/><span className="wordmark"><span className="wordmark-script">Shop with</span><span className="wordmark-serif">SONA</span></span></Link><button className="mobile-menu icon-btn" onClick={()=>setOpen(!open)}><Menu/></button><nav className={open?"nav open":"nav"}><NavLink to="/">Home</NavLink><NavLink to="/shop">Shop</NavLink><NavLink to="/about">About</NavLink><NavLink to="/track">Track Order</NavLink><a className="nav-franchise" href="https://forms.gle/wPExQLkDGBYJ6xiMA" target="_blank" rel="noopener noreferrer">Franchise</a></nav><div className="header-actions"><Link to="/wishlist" aria-label="Wishlist"><Heart/><sup>{wish.length}</sup></Link><Link to="/cart" aria-label="Cart"><ShoppingBag/><sup>{cart.reduce((s,x)=>s+x.quantity,0)}</sup></Link>{user?<Link to="/account" aria-label="Account"><User/></Link>:<Link to="/login" aria-label="Login"><User/></Link>}</div></header></>
}
function Footer(){return <footer className="footer"><div><div className="brand light brand-image footer-brand"><img src="/shopwithsona-mark.jpg" alt="ShopWithSona logo"/><span className="wordmark"><span className="wordmark-script">Shop with</span><span className="wordmark-serif">SONA</span></span></div><p>Beautiful details. Unforgettable moments.</p></div><div><b>Explore</b><Link to="/shop">Shop jewellery</Link><Link to="/about">Our story</Link><Link to="/track">Track order</Link></div><div><b>Help</b><Link to="/contact">Contact</Link><Link to="/contact">Shipping & returns</Link><Link to="/contact">FAQs</Link></div><div><b>Stay connected</b><p>Follow us for new arrivals and offers.</p><small>© {new Date().getFullYear()} ShopWithSona</small></div></footer>}
const categories=["Necklaces","Earrings","Bangles","Rings","Sets","Dresses"];
const allCategories=["Earrings","Chains","Bracelets","Rings","Anklets","Antique Bangles","Antique Ghumka","Dresses","Accessories","For Love","Birthday Special","Special Occasion","Toys","Dress"];
function PromoBannerSlider(){
 const [siteContent,setSiteContent]=useState({});
 useEffect(()=>{api("/site-content").then(setSiteContent).catch(()=>{})},[]);
 const slides=[
  {
   eyebrow:"THE LATEST EDIT",kicker:"JUST ARRIVED",
   title:<>Fresh arrivals,<br/><em>fresh reasons</em><br/>to shine.</>,
   body:"Explore the newest jewellery styles, selected for your everyday moments and celebrations.",
   cta:"Explore new arrivals",to:"/shop",
   image:siteContent.hero_promo_1||"https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=1800&auto=format&fit=crop&q=90",
   alt:"Elegant gold-tone jewellery from the latest collection"
  },
  {
   eyebrow:"EVERYDAY, ELEVATED",kicker:"ANTI-TARNISH EDIT",
   title:<>A little shine,<br/><em>every single</em><br/>day.</>,
   body:"Meet versatile pieces made to complement your everyday style, from subtle layers to statement details.",
   cta:"Shop the women’s edit",to:"/shop?category=Women",
   image:siteContent.hero_promo_2||"https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=1800&auto=format&fit=crop&q=90",
   alt:"Close-up editorial jewellery styling"
  },
  {
   eyebrow:"TIMELESS BY NATURE",kicker:"THE ANTIQUE EDIT",
   title:<>Tradition with<br/><em>a modern</em><br/>glow.</>,
   body:"Discover beautiful traditional-inspired details for celebrations, gifting and moments worth remembering.",
   cta:"Explore the collection",to:"/shop?category=Antique%20Bangles",
   image:siteContent.hero_promo_3||"https://images.unsplash.com/photo-1635767798638-3665a6e7e5e9?w=1800&auto=format&fit=crop&q=90",
   alt:"Traditional-inspired statement jewellery"
  }
 ];
 const [active,setActive]=useState(0);
 // Automatically rotate the main hero banners every 2.7 seconds.
 useEffect(()=>{
  const timer=window.setInterval(()=>setActive(current=>(current+1)%slides.length),2700);
  return ()=>window.clearInterval(timer);
 },[slides.length]);
 const lastZone=useRef(0);
 const changeWithCursor=e=>{
  if(e.pointerType==="touch")return;
  const rect=e.currentTarget.getBoundingClientRect();
  const x=(e.clientX-rect.left)/rect.width;
  const zone=x<.34?-1:x>.66?1:0;
  if(zone!==0&&zone!==lastZone.current)setActive(v=>(v+zone+slides.length)%slides.length);
  lastZone.current=zone;
 };
 const slide=slides[active];
 return <section className="logo-promo-slider logo-promo-static cursor-driven-promo" onPointerMove={changeWithCursor} onPointerLeave={()=>{lastZone.current=0}} aria-label="ShopWithSona promotions. Move your cursor left or right to change the banner." tabIndex={0} onKeyDown={e=>{if(e.key==="ArrowLeft")setActive(v=>(v+slides.length-1)%slides.length);if(e.key==="ArrowRight")setActive(v=>(v+1)%slides.length)}}>
  {slides.map((item,index)=><img key={item.eyebrow} className={`logo-promo-image promo-slide-image ${index===active?"is-active":""}`} src={item.image} alt={item.alt} loading={index===0?"eager":"lazy"}/>) }
  <div className="logo-promo-shade"/>
  <div className="logo-promo-content" key={slide.eyebrow}>
   <span className="logo-promo-eyebrow">{slide.eyebrow}</span>
   <span className="logo-promo-kicker">{slide.kicker}</span>
   <h2>{slide.title}</h2>
   <p>{slide.body}</p>
   <Link className="logo-promo-cta" to={slide.to}>{slide.cta}<ArrowRight size={16}/></Link>
  </div>
  <div className="cursor-promo-hint" aria-hidden="true"><span>MOVE CURSOR</span><i/> <span>LEFT / RIGHT</span></div>
 </section>
}

function PhotoCampaignBanner(){
 return <section className="photo-campaign luxury-campaign" aria-label="ShopWithSona luxury fashion campaign">
  <img src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=2200&auto=format&fit=crop&q=90" alt="Editorial fashion campaign for ShopWithSona"/>
  <div className="photo-campaign-shade"/>
  <div className="photo-campaign-copy"><span>SHOPWITHSONA · THE SIGNATURE EDIT</span><h1>Elegance is<br/><em>in every detail.</em></h1><p>Discover thoughtfully chosen accessories and timeless pieces for the moments that matter.</p><Link className="btn" to="/shop">Explore the collection <ArrowRight size={17}/></Link></div>
  <span className="photo-campaign-mark">A MORE CONSIDERED WAY TO SHINE</span>
  <div className="campaign-side-note">THE NEW SEASON · 2026</div>
 </section>
}


function Immersive3DHero(){
 const sectionRef=useRef(null);
 const videoRef=useRef(null);
 useEffect(()=>{
  const section=sectionRef.current;
  const video=videoRef.current;
  if(!section||!video)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduced){video.pause();return;}
  let raf=0,active=false,desired=0,loaded=false;
  const measure=()=>{
   const rect=section.getBoundingClientRect();
   const travel=Math.max(1,section.offsetHeight-window.innerHeight);
   desired=Math.min(1,Math.max(0,-rect.top/travel));
   if(!raf)raf=requestAnimationFrame(render);
  };
  const render=()=>{
   raf=0;
   if(!active||!Number.isFinite(video.duration)||video.duration<=0||video.seeking||video.readyState<2)return;
   const target=Math.min(video.duration-.001,Math.max(0,desired*video.duration));
   // Direct frame mapping (no easing), so the animation follows the user's scroll position.
   // If the browser is decoding a seek, wait for seeked and then jump to the latest target.
   if(Math.abs(video.currentTime-target)>(1/30)){
    try{video.currentTime=target}catch{}
   }
  };
  const onSeeked=()=>{if(active&&!raf)raf=requestAnimationFrame(render)};
  const observer=new IntersectionObserver(entries=>{
   active=entries.some(entry=>entry.isIntersecting);
   if(active){
    if(!loaded){loaded=true;video.preload="auto";video.load();}
    measure();
   }
   else if(raf){cancelAnimationFrame(raf);raf=0;}
  },{threshold:0,rootMargin:"900px 0px 900px 0px"});
  observer.observe(section);
  window.addEventListener("scroll",measure,{passive:true});
  window.addEventListener("resize",measure,{passive:true});
  document.addEventListener("visibilitychange",measure);
  video.pause();
  video.addEventListener("loadedmetadata",measure);
  video.addEventListener("loadeddata",measure);
  video.addEventListener("canplay",measure);
  video.addEventListener("seeked",onSeeked);
  return ()=>{
   observer.disconnect();window.removeEventListener("scroll",measure);window.removeEventListener("resize",measure);
   document.removeEventListener("visibilitychange",measure);video.removeEventListener("loadedmetadata",measure);
   video.removeEventListener("loadeddata",measure);video.removeEventListener("canplay",measure);
   video.removeEventListener("seeked",onSeeked);if(raf)cancelAnimationFrame(raf);video.pause();
  };
 },[]);
 return <section ref={sectionRef} className="immersive-3d-hero blender-scroll-hero" aria-label="ShopWithSona scroll-controlled 3D jewellery campaign">
  <div className="blender-sticky-stage">
   <video ref={videoRef} className="blender-hero-video" muted playsInline preload="none" poster="/sona-blender-poster.webp" aria-label="Scroll to move through the ShopWithSona 3D jewellery animation">
    <source src="/sona-blender-scroll-4k-scrub.mp4" type="video/mp4"/>
   </video>
   <div className="blender-depth-glow" aria-hidden="true"/><div className="blender-video-vignette" aria-hidden="true"/>
   <Link className="blender-video-cta" to="/shop" aria-label="Explore the ShopWithSona collection"/>
  </div>
 </section>
}

function CollectionLinks({title,items,description,collection}){
 return <section className="collection-reveal" aria-label={title+" categories"}>
  <div className="collection-reveal-head"><span className="eyebrow">EXPLORE THE COLLECTION</span><h3>{title}</h3><p>{description}</p></div>
  <div className="collection-reveal-grid">{items.map(([name,tag,icon])=><Link key={name} to={"/shop?collection="+encodeURIComponent(collection)+"&category="+encodeURIComponent(name)} className="collection-tile"><span className="collection-tile-icon">{icon}</span><span><b>{name}</b><small>{tag}</small></span><ArrowRight size={17}/></Link>)}</div>
 </section>
}
function Home(){
 const navigate=useNavigate();
 const navigateToCollection=(key)=>navigate("/shop?collection="+encodeURIComponent(key==="Hamper"?"Hamper":key));
 const [products,setProducts]=useState([]);
 const [expanded,setExpanded]=useState("");
 const [offerActive,setOfferActive]=useState(0);
 const [siteContent,setSiteContent]=useState({});
 useEffect(()=>{api("/site-content").then(setSiteContent).catch(()=>{})},[]);
 const offerSlides=[
  {eyebrow:"A LITTLE EXTRA TO LOVE",title:"Special Discounts",cta:"Shop the savings",to:"/shop",image:siteContent.promo_offer||"https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=1800&auto=format&fit=crop&q=90",alt:"Elegant gold jewellery for special discounts"},
  {eyebrow:"JUST FOR YOU",title:"Exclusive Offers",cta:"Explore the offers",to:"/shop",image:siteContent.promo_main||"https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=1800&auto=format&fit=crop&q=90",alt:"Beautiful jewellery pieces in a curated offer edit"},
  {eyebrow:"FRESH FINDS, NEW FEELINGS",title:"New Arrivals",cta:"Discover what’s new",to:"/shop?sort=newest",image:siteContent.promo_new_arrivals||"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=1800&auto=format&fit=crop&q=90",alt:"New season statement earrings and jewellery"}
 ];
 // Automatically rotate offer and new-arrival banners every 2.7 seconds.
 useEffect(()=>{
  const timer=window.setInterval(()=>setOfferActive(current=>(current+1)%offerSlides.length),2700);
  return ()=>window.clearInterval(timer);
 },[offerSlides.length]);
 useEffect(()=>{api("/products?featured=true").then(setProducts).catch(()=>{})},[]);
 const collections={
  Women:{collection:"Women",title:"Women’s Collection",description:"Everyday elegance, statement jewellery and beautiful wardrobe favourites.",items:[["Earrings","Beautiful finishing touches","✧"],["Chains","Layer it your way","❀"],["Bracelets","A little everyday shine","◉"],["Rings","Made to make a statement","✦"],["Anklets","Delicate details","❋"],["Antique Bangles","Traditional charm","♕"],["Antique Ghumka","Classic occasion style","❈"],["Dresses","Style for every occasion","♧"]]},
  Men:{collection:"Men",title:"Men’s Collection",description:"Explore accessories selected for a confident everyday look.",items:[["Earrings","Modern finishing touches","✧"],["Rings","Distinctive everyday style","✦"],["Chains","Classic and contemporary","⌁"],["Bracelets","Easy everyday detail","◉"],["Accessories","Complete your look","◇"]]},
  Hamper:{collection:"Hamper",title:"Customized Hamper Box",description:"Thoughtful gifts, made personal for the people and moments you love.",items:[["For Love","A little something from the heart","♡"],["Birthday Special","Make their birthday memorable","✧"],["Special Occasion","Celebrate every milestone","❀"]]},
  Kids:{collection:"Kids",title:"Kids’ Collection",description:"Little favourites, playful finds and fun accessories.",items:[["Toys","Big smiles and little joys","☆"],["Dress","Cute styles for little ones","♧"],["Accessories","Finishing touches for kids","◇"]]}
 };
 const cards=[
  ["Women","THE FEMININE EDIT","Women",siteContent.category_women||"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=1100&auto=format&fit=crop&q=88"],
  ["Men","THE MODERN EDIT","Men",siteContent.category_men||"https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?w=1100&auto=format&fit=crop&q=88"],
  ["Hamper","MADE WITH MEANING","Customized Hamper Box",siteContent.category_hamper||"https://images.unsplash.com/photo-1512909006721-3d6018887383?w=1100&auto=format&fit=crop&q=88"],
  ["Kids","LITTLE JOY, BIG SMILES","Kits",siteContent.category_kits||"https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=1100&auto=format&fit=crop&q=88"]
 ];
 return <main className="luxury-home">
  <Immersive3DHero/>
  <section className="home-offer-slider cursor-driven-offers" aria-label="Shop offers and new arrivals" onPointerMove={e=>{if(e.pointerType==="touch")return;const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/r.width;const zone=x<.28?-1:x>.72?1:0;if(zone&&e.currentTarget.dataset.zone!==String(zone))setOfferActive(v=>(v+zone+offerSlides.length)%offerSlides.length);e.currentTarget.dataset.zone=String(zone)}} onPointerLeave={e=>{e.currentTarget.dataset.zone="0"}} tabIndex={0} onKeyDown={e=>{if(e.key==="ArrowLeft")setOfferActive(v=>(v+offerSlides.length-1)%offerSlides.length);if(e.key==="ArrowRight")setOfferActive(v=>(v+1)%offerSlides.length)}}>
   {offerSlides.map((slide,index)=><Link key={slide.title} to={slide.to} className={`home-offer-slide ${index===offerActive?"is-active":""}`} aria-hidden={index!==offerActive} tabIndex={index===offerActive?0:-1}>
    <img src={slide.image} alt={slide.alt} loading={index===0?"eager":"lazy"}/>
    <span className="home-offer-shade"/>
    <span className="home-offer-copy"><small>{slide.eyebrow}</small><b>{slide.title}</b><em>{slide.cta} <ArrowRight size={16}/></em></span>
   </Link>)}
   <div className="cursor-promo-hint" aria-hidden="true"><span>MOVE CURSOR</span><i/> <span>LEFT / RIGHT</span></div>
  </section>
  <section className="section home-category-showcase" aria-label="Shop by collection">
   <div className="section-heading"><span className="eyebrow">FIND YOUR SOMETHING SPECIAL</span><h2>Shop by category</h2><p>Thoughtfully picked collections for every style and every little moment.</p></div>
   <div className="home-category-grid">{cards.map(([key,kicker,label,img])=><button type="button" key={key} onClick={()=>navigateToCollection(key)} aria-expanded={false} className={`home-category-card ${key.toLowerCase()} ${expanded===key?"selected":""}`}>
    <img src={img} alt={label+" collection"} loading="lazy"/><span className="home-category-shade"/><span className="home-category-copy"><small>{kicker}</small><b>{key==="Hamper"?<>Customized<br/>Hamper Box</>:label}</b><em>{expanded===key?"Close categories":"Explore collection"} <ArrowRight size={16}/></em></span>
   </button>)}</div>
  </section>
  <section className="section featured-luxury-section"><div className="section-heading"><span className="eyebrow">A SELECTION OF FAVOURITES</span><h2>The pieces to know</h2><p>Discover the styles our customers come back to.</p></div><ProductGrid products={products}/><div className="center"><Link to="/shop" className="btn outline">View the full collection <ArrowRight size={16}/></Link></div></section>
  <FAQSection/>
  <ReviewTicker/>
  <section className="luxury-statement"><span>SHOPWITHSONA</span><p>“True style lives in the details.”</p><Link to="/about">Discover our story <ArrowRight size={14}/></Link></section>
  <section className="benefits">{[[Truck,"Complimentary delivery","On orders above ₹1,999"],[RefreshCw,"Easy returns","Within 7 days*"],[ShieldCheck,"A secure experience","Shop with confidence"]].map(([I,t,d])=><div key={t}><I/><b>{t}</b><span>{d}</span></div>)}</section>
 </main>
}

function ReviewTicker(){
 const [reviews,setReviews]=useState([]);
 useEffect(()=>{api("/reviews/recent").then(setReviews).catch(()=>setReviews([]))},[]);
 if(!reviews.length)return <section className="review-ticker-section"><div className="review-ticker-heading"><span className="eyebrow">CUSTOMER REVIEWS</span><h2>What our customers say</h2><p>Customer reviews will appear here as soon as shoppers share their experiences. Purchased something you love? Share a review on its product page.</p><Link className="review-cta" to="/shop">Explore the collection <ArrowRight size={15}/></Link></div></section>;
 const doubled=[...reviews,...reviews];
 return <section className="review-ticker-section"><div className="review-ticker-heading"><span className="eyebrow">KIND WORDS, BEAUTIFULLY SHARED</span><h2>Love, in every little detail.</h2><p>Real notes from ShopWithSona customers.</p></div><div className="review-ticker-mask"><div className="review-ticker-track">{doubled.map((r,i)=><article className="review-ticker-card" key={`${r.id}-${i}`}><div className="review-stars">{'★'.repeat(Math.max(1,Math.min(5,Number(r.rating)||5)))}</div><p>“{r.comment||'A lovely addition to my collection.'}”</p><b>{r.user_name}</b><small>{r.product_name}</small></article>)}</div></div></section>;
}
function ReviewForm({productId,onSubmitted}){
 const [rating,setRating]=useState(5),[comment,setComment]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);setNotice("");try{await api("/reviews",{method:"POST",body:JSON.stringify({productId,rating,comment})});setComment("");setNotice("Thank you! Your review was submitted and will appear after admin approval.");onSubmitted?.()}catch(err){setNotice(err.message+ (err.message.toLowerCase().includes("token")?" Please sign in first.":""))}finally{setBusy(false)}}
 return <form className="review-form" onSubmit={submit}><h4>Share your experience</h4><label>Rating <select value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option value={n} key={n}>{n} stars</option>)}</select></label><label>Your review<textarea value={comment} onChange={e=>setComment(e.target.value)} rows="3" maxLength="800" placeholder="Tell us what you loved about this piece…" required/></label><button className="btn" disabled={busy}>{busy?"Submitting…":"Submit review"}</button>{notice&&<p className="review-notice">{notice}</p>}</form>;
}
function FAQSection(){
 const items=[
  ["How can I place an order?","Explore the collection, add your favourites to the bag and follow the secure checkout steps."],
  ["What payment options are available?","Available payment methods are shown at checkout. Please follow the instructions displayed for your order."],
  ["How much is delivery?","Delivery is complimentary on orders above ₹1,999. Shipping charges, if applicable, are shown at checkout."],
  ["How can I track my order?","Use the Track Order link in the website header and enter the order ID from your confirmation."],
  ["Can I ask for help before ordering?","Yes. Use the floating WhatsApp button when it is enabled, or message us on Instagram @sona_accessorie."],
  ["How do I share a review?","Open a product page, sign in to your account, and use the Share your experience form below the product details."],
 ];
 const [open,setOpen]=useState(0);
 return <section className="sona-faq-section"><div className="faq-intro"><span className="eyebrow">HERE TO HELP</span><h2>Frequently asked<br/><em>questions.</em></h2><p>A little clarity makes every lovely purchase feel even better.</p><Link to="/contact" className="faq-contact">Still need help? Contact us <ArrowRight size={15}/></Link></div><div className="faq-list">{items.map(([q,a],i)=><article className={open===i?"faq-item open":"faq-item"} key={q}><button onClick={()=>setOpen(open===i?-1:i)} aria-expanded={open===i}><span>{q}</span><ChevronDown size={18}/></button>{open===i&&<p>{a}</p>}</article>)}</div></section>;
}

function LogoScrollShowcase(){
 const sectionRef=React.useRef(null);
 const canvasRef=React.useRef(null);
 const rafRef=React.useRef(0);
 const sheetsRef=React.useRef([]);
 const lastFrameRef=React.useRef(-1);
 useEffect(()=>{
  const section=sectionRef.current,canvas=canvasRef.current;
  const ctx=canvas?.getContext('2d',{alpha:true,desynchronized:true});
  if(!section||!canvas||!ctx)return;
  const FRAME_COUNT=150,FRAMES_PER_SHEET=16,SHEET_COUNT=10;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const renderScale=Math.min(2,Math.max(1,window.devicePixelRatio||1));
  const renderSize=Math.round(720*renderScale);
  canvas.width=renderSize;canvas.height=renderSize;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  let disposed=false;
  const cache=sheetsRef.current;
  const ensureSheet=index=>{
   if(index<0||index>=SHEET_COUNT)return Promise.resolve(null);
   if(cache[index]?.promise)return cache[index].promise;
   const img=new Image();img.decoding='async';
   const entry={img,promise:null,ready:false};cache[index]=entry;
   entry.promise=new Promise(resolve=>{
    img.onload=async()=>{try{if(img.decode)await img.decode()}catch(e){}entry.ready=true;resolve(img)};
    img.onerror=()=>resolve(null);
    img.src=`/sona-scroll-sheets/sheet_${String(index).padStart(2,'0')}.webp`;
    if(img.complete&&img.naturalWidth){entry.ready=true;resolve(img)}
   });
   return entry.promise;
  };
  const drawFrame=frame=>{
   if(disposed||frame===lastFrameRef.current)return;
   const sheetIndex=Math.min(SHEET_COUNT-1,Math.floor(frame/FRAMES_PER_SHEET));
   const local=frame%FRAMES_PER_SHEET,entry=cache[sheetIndex];
   if(!entry?.ready)return;
   ctx.clearRect(0,0,renderSize,renderSize);
   ctx.filter='brightness(1.07) saturate(1.08) contrast(1.025)';
   ctx.drawImage(entry.img,(local%4)*720,Math.floor(local/4)*720,720,720,0,0,renderSize,renderSize);
   ctx.filter='none';
   lastFrameRef.current=frame;
  };
  const paint=()=>{
   if(disposed)return;
   const rect=section.getBoundingClientRect();
   const progress=clamp(-rect.top/Math.max(1,rect.height-window.innerHeight));
   const frame=Math.min(FRAME_COUNT-1,Math.round(progress*(FRAME_COUNT-1)));
   const sheetIndex=Math.floor(frame/FRAMES_PER_SHEET);
   if(!cache[sheetIndex]?.ready)ensureSheet(sheetIndex).then(()=>drawFrame(frame));
   else drawFrame(frame);
   if(sheetIndex+1<SHEET_COUNT)ensureSheet(sheetIndex+1);
   // Keep only the current and neighbouring atlases decoded to protect mobile memory.
   cache.forEach((entry,index)=>{
    if(entry&&Math.abs(index-sheetIndex)>1){entry.img.onload=null;entry.img.onerror=null;entry.img.src='';cache[index]=null;}
   });
  };
  const update=()=>{cancelAnimationFrame(rafRef.current);rafRef.current=requestAnimationFrame(paint)};
  ensureSheet(0).then(()=>{if(!disposed){drawFrame(0);update()}});
  ensureSheet(1);
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update,{passive:true});
  update();
  return()=>{disposed=true;cancelAnimationFrame(rafRef.current);window.removeEventListener('scroll',update);window.removeEventListener('resize',update);cache.forEach(e=>{if(e?.img){e.img.onload=null;e.img.onerror=null}})};
 },[]);
 return <section className="logo-scroll-section blender-scroll-section fullwidth-logo-hero" ref={sectionRef} aria-label="ShopWithSona full-width animated 3D logo reveal">
  <div className="logo-scroll-sticky blender-scroll-sticky">
   <div className="logo-scroll-copy blender-scroll-copy logo-promo-column">
    <PromoBannerSlider/>
   </div>
   <div className="blender-video-stage"><div className="blender-video-halo"/><canvas ref={canvasRef} className="blender-scroll-canvas" aria-label="Scroll-controlled ShopWithSona 3D logo animation"/></div>
  </div>
 </section>
}

function ProductGrid({products}){
 const {add,toggle,wish}=useStoreCtx();
 if(!products.length)return <div className="empty">Products will appear here once the catalogue is loaded.</div>;
 return <div className="product-grid">{products.map(p=><article className="product-card" key={p.id}><div className="product-photo"><Link to={`/product/${p.id}`}><img src={p.image||fallback} onError={e=>e.currentTarget.src=fallback}/></Link><button className={"heart-float "+(wish.some(x=>x.id===p.id)?"selected":"")} onClick={()=>toggle(p)} aria-label="Add to wishlist"><Heart size={18}/></button>{p.featured===1&&<span className="tag">Bestseller</span>}</div><div className="product-info"><Link to={`/product/${p.id}`} className="product-name">{p.name}</Link><div className="rating"><Star size={14} fill="currentColor"/> 4.8 <span>({p.stock>0?"In stock":"Sold out"})</span></div><div className="price">{money(p.price)} {p.compare_price>p.price&&<del>{money(p.compare_price)}</del>}</div><button className="btn small full" disabled={p.stock<=0} onClick={()=>add(p)}> <ShoppingBag size={15}/> Add to cart</button></div></article>)}</div>
}
function Shop(){
 const params=new URLSearchParams(location.search);
 const initialCollection=params.get("collection")||"";
 const [products,setProducts]=useState([]),[collection,setCollection]=useState(initialCollection),[category,setCategory]=useState(params.get("category")||""),[search,setSearch]=useState(params.get("search")||""),[sort,setSort]=useState("newest"),[max,setMax]=useState(10000);
 useEffect(()=>{api("/products").then(setProducts).catch(()=>{})},[]);
 const collectionCategories={
  Women:["Earrings","Chains","Bracelets","Rings","Anklets","Antique Bangles","Antique Ghumka","Dresses"],
  Men:["Earrings","Rings","Chains","Bracelets","Accessories"],
  Hamper:["For Love","Birthday Special","Special Occasion"],
  Kids:["Toys","Dress","Accessories"]
 };
 const collectionTitle=collection==="Hamper"?"Customized Hamper Box":collection?collection+"’s Collection":"Shop all collections";
 const categoryItems=collectionCategories[collection]||[];
 const filtered=useMemo(()=>products.filter(p=>(!collection||p.collection===collection)&&(!category||p.category===category)&&(!search||p.name.toLowerCase().includes(search.toLowerCase()))&&p.price<=max).sort((a,b)=>sort==="low"?a.price-b.price:sort==="high"?b.price-a.price:sort==="popular"?b.featured-a.featured:b.id-a.id),[products,collection,category,search,sort,max]);
 const chooseCollection=value=>{setCollection(value);setCategory("");};
 const clear=()=>{setCollection("");setCategory("");setSearch("");setMax(10000);setSort("newest")};
 return <main className="page collection-shop-page">
  <div className="breadcrumb"><Link to="/">Home</Link> / {collectionTitle}</div>
  <div className="shop-head collection-shop-head"><div><span className="eyebrow">THE SHOPWITHSONA EDIT</span><h1>{collectionTitle}</h1><p>{filtered.length} beautiful pieces to explore</p></div></div>
  <div className="collection-shop-layout">
   <aside className="collection-filter-sidebar">
    <div className="sidebar-filter-heading"><h2>Filters</h2><button className="text-btn" onClick={clear}>Clear all</button></div>
    <div className="sidebar-filter-group">
     <h3>{collection==="Hamper"?"Customized Hamper Box":collection}’s Collections</h3>
     <div className="current-collection-filter" aria-current="page">
      <span>{collection==="Hamper"?"Customized Hamper Box":collection}</span><span className="collection-check">✓</span>
     </div>
    </div>
    {collection&&<div className="sidebar-filter-group"><h3>{collection==="Hamper"?"Hamper box":collection} categories</h3>
     <button type="button" className={!category?"active":""} onClick={()=>setCategory("")}>All {collection==="Hamper"?"gifts":collection.toLowerCase()}<span>›</span></button>
     {categoryItems.map(item=><button type="button" key={item} className={category===item?"active":""} onClick={()=>setCategory(item)}>{item}<span>{category===item?"✓":"›"}</span></button>)}
    </div>}
    <div className="sidebar-filter-group price-filter"><h3>Price range</h3><div className="price-range-label"><span>₹0</span><b>{max>=10000?"Any price":money(max)}</b></div><input aria-label="Maximum price" type="range" min="500" max="10000" step="250" value={max} onChange={e=>setMax(Number(e.target.value))}/><div className="price-range-label"><small>₹500</small><small>₹10,000+</small></div>
     <div className="price-presets">{[[1000,"Under ₹1,000"],[2000,"Under ₹2,000"],[3000,"Under ₹3,000"],[5000,"Under ₹5,000"],[10000,"Any price"]].map(([value,label])=><button type="button" key={value} className={max===value?"active":""} onClick={()=>setMax(value)}>{label}</button>)}</div>
    </div>
   </aside>
   <section className="collection-shop-results">
    <div className="collection-results-toolbar"><label>Search <input className="field" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a piece..."/></label><label>Sort by <select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest</option><option value="low">Price: Low to high</option><option value="high">Price: High to low</option><option value="popular">Featured first</option></select></label></div>
    <div className="active-filter-summary"><span>{collectionTitle}</span>{category&&<span>{category}</span>}<b>{filtered.length} products</b></div>
    <ProductGrid products={filtered}/>{!filtered.length&&<div className="empty">No products found in this collection yet. Try another category or clear the filters.</div>}
   </section>
  </div>
 </main>
}
function Product(){
 const {id}=useParams(),{add,toggle,wish}=useStoreCtx(),[p,setP]=useState(null),[qty,setQty]=useState(1),[activeImage,setActiveImage]=useState("");
 useEffect(()=>{api(`/products/${id}`).then(x=>{setP(x);setActiveImage(x.image||"")}).catch(()=>setP(false));},[id]);
 if(p===null)return <div className="empty">Loading product…</div>;if(!p)return <Info title="Product unavailable" text="This product may have been removed."/>
 return <main className="page"><div className="breadcrumb"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / {p.name}</div><div className="product-detail"><div className="detail-image"><img src={activeImage||p.image||fallback} onError={e=>e.currentTarget.src=fallback}/>{(p.images||[]).length>1&&<div className="product-gallery-thumbs">{p.images.map((src,i)=><button type="button" key={src+i} className={activeImage===src?"active":""} onClick={()=>setActiveImage(src)}><img src={src} alt={`${p.name} view ${i+1}`}/></button>)}</div>}</div><div className="detail-copy"><span className="eyebrow">{p.category}</span><h1>{p.name}</h1><div className="rating"><Star fill="currentColor" size={16}/> 4.8 <span>Customer favourite</span></div><div className="detail-price">{money(p.price)} {p.compare_price>p.price&&<del>{money(p.compare_price)}</del>}</div><p>{p.description}</p><p className={p.stock>0?"stock":"out-stock"}>{p.stock>0?`✓ In stock · ${p.stock} available`:"Currently out of stock"}</p><div className="quantity"><button onClick={()=>setQty(Math.max(1,qty-1))}><Minus/></button><b>{qty}</b><button onClick={()=>setQty(Math.min(10,qty+1))}><Plus/></button></div><button className="btn full" disabled={!p.stock} onClick={()=>add(p,qty)}><ShoppingBag size={18}/> Add to cart</button><button className="btn outline full" onClick={()=>toggle(p)}><Heart size={17}/> {wish.some(x=>x.id===p.id)?"Remove from wishlist":"Add to wishlist"}</button><div className="trust-row"><span><Truck/> Free shipping over ₹1,999</span><span><ShieldCheck/> Secure checkout</span></div></div></div><section className="section"><h2>Product details</h2><p>{p.description}</p><h3>Customer reviews</h3>{p.reviews?.length?p.reviews.map(r=><p className="product-review-line" key={r.id}>⭐ {r.rating}/5 · <b>{r.user_name}</b>: {r.comment}</p>):<p className="muted">No reviews yet. Be the first to share your experience.</p>}<ReviewForm productId={p.id} onSubmitted={()=>api(`/products/${id}`).then(setP).catch(()=>{})}/></section></main>
}
function Cart(){
 const {cart,change,remove,user}=useStoreCtx(),nav=useNavigate(),subtotal=cart.reduce((s,x)=>s+x.price*x.quantity,0),shipping=subtotal>=1999||!subtotal?0:79;
 return <main className="page"><h1>Your shopping bag <small>({cart.reduce((s,x)=>s+x.quantity,0)} items)</small></h1>{!cart.length?<div className="empty"><ShoppingBag size={40}/><h2>Your bag is waiting for something lovely.</h2><Link className="btn" to="/shop">Continue shopping</Link></div>:<div className="cart-layout"><div className="cart-items">{cart.map(p=><div className="cart-item" key={p.id}><img src={p.image||fallback}/><div className="cart-product"><Link to={`/product/${p.id}`}>{p.name}</Link><b>{money(p.price)}</b><div className="quantity compact"><button onClick={()=>change(p.id,p.quantity-1)}><Minus/></button>{p.quantity}<button onClick={()=>change(p.id,p.quantity+1)}><Plus/></button></div></div><b>{money(p.price*p.quantity)}</b><button className="icon-btn" onClick={()=>remove(p.id)} aria-label="Remove item"><Trash2/></button></div>)}</div><aside className="summary"><h3>Order summary</h3><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Shipping</span><b>{shipping?money(shipping):"Free"}</b></div><hr/><div className="total"><span>Total</span><b>{money(subtotal+shipping)}</b></div><p className="muted">{subtotal<1999?`Add ${money(1999-subtotal)} more for free shipping.`:"You've unlocked free shipping!"}</p><button className="btn full" onClick={()=>nav(user?"/checkout":"/login?next=/checkout")}>Proceed to checkout <ArrowRight size={16}/></button><Link className="text-btn center" to="/shop">Continue shopping</Link></aside></div>}</main>
}
function Checkout(){
 const {cart,setCart,user}=useStoreCtx(),nav=useNavigate(),[addresses,setAddresses]=useState([]),[selectedAddress,setSelectedAddress]=useState(""),[form,setForm]=useState({name:user?.name||"",email:user?.email||"",phone:user?.phone||"",address:"",city:"",state:"Tamil Nadu",pincode:""}),[method,setMethod]=useState("UPI"),[proof,setProof]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState(null);
 useEffect(()=>{if(!user)nav("/login?next=/checkout",{replace:true})},[user,nav]);
 useEffect(()=>{if(user)api("/addresses").then(rows=>{setAddresses(rows);const a=rows.find(x=>x.is_default===1)||rows[0];if(a){setSelectedAddress(String(a.id));setForm(f=>({...f,name:a.recipient_name,email:user.email,phone:a.phone,address:a.address,city:a.city,state:a.state,pincode:a.pincode}))}}).catch(()=>{})},[user]);
 const chooseAddress=id=>{setSelectedAddress(id);const a=addresses.find(x=>String(x.id)===id);if(a)setForm(f=>({...f,name:a.recipient_name,phone:a.phone,address:a.address,city:a.city,state:a.state,pincode:a.pincode}))};
 const subtotal=cart.reduce((s,x)=>s+x.price*x.quantity,0),shipping=subtotal>=1999?0:79;
 const update=e=>setForm({...form,[e.target.name]:e.target.value});
 async function place(e){e.preventDefault();setError("");setBusy(true);try{
  let paymentProof="";if(proof){const fd=new FormData();fd.append("proof",proof);const uploaded=await api("/upload/payment-proof",{method:"POST",body:fd});paymentProof=uploaded.url;}
  const data=await api("/orders",{method:"POST",body:JSON.stringify({customer:form,items:cart.map(x=>({id:x.id,quantity:x.quantity})),paymentMethod:method,paymentProof})});
  setCart([]);setSuccess(data);
 }catch(err){setError(err.message)}finally{setBusy(false)}}
 if(!cart.length&&!success)return <div className="page empty"><h2>Your cart is empty.</h2><Link to="/shop" className="btn">Shop now</Link></div>;
 if(success)return <main className="page success"><CheckCircle size={60}/><h1>Thank you for your order!</h1><p>Your order has been placed successfully.</p><h2>{success.orderCode}</h2><p>Total: {money(success.total)}</p><p className="muted">Keep your order ID to track its progress. Payment is pending verification if you selected manual payment.</p>{success.whatsappNotificationsConfigured&&<p className="muted">Your invoice and order confirmation will be sent to your WhatsApp number, subject to WhatsApp delivery and template approval.</p>}<Link className="btn" to="/track">Track your order</Link></main>;
 return <main className="page"><h1>Secure checkout</h1><form className="checkout-layout" onSubmit={place}><div className="checkout-fields"><section className="panel"><h2>1. Contact details</h2><div className="form-grid"><Field label="Full name" name="name" value={form.name} onChange={update} required/><Field label="Mobile number" name="phone" value={form.phone} onChange={update} required/><Field label="Email address" name="email" value={form.email} onChange={update} type="email" required/></div></section><section className="panel"><h2>2. Delivery address</h2>{addresses.length>0&&<label className="form-field saved-address-select">Choose a saved address<select value={selectedAddress} onChange={e=>chooseAddress(e.target.value)}><option value="">Enter a new address</option>{addresses.map(a=><option value={a.id} key={a.id}>{a.label} · {a.address}, {a.city}</option>)}</select></label>}<div className="form-grid"><Field label="Address" name="address" value={form.address} onChange={update} required wide/><Field label="City" name="city" value={form.city} onChange={update} required/><Field label="State" name="state" value={form.state} onChange={update} required/><Field label="PIN code" name="pincode" value={form.pincode} onChange={update} required/></div></section><section className="panel"><h2>3. Payment method</h2><label className="radio-card"><input type="radio" checked={method==="UPI"} onChange={()=>setMethod("UPI")}/> <span><b>UPI transfer</b><small>Pay using your UPI app. Replace the sample UPI ID in the setup guide with your verified business UPI ID.</small><strong>sonaaccessories@upi</strong></span></label><label className="radio-card"><input type="radio" checked={method==="COD"} onChange={()=>setMethod("COD")}/> <span><b>Cash on delivery</b><small>Pay when your order arrives. Availability must be confirmed before launch.</small></span></label><label className="upload-proof"><Upload/> Upload payment screenshot (optional for demo)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setProof(e.target.files[0]||null)}/>{proof&&<small>{proof.name}</small>}</label></section>{error&&<p className="error">{error}</p>}<button className="btn full" disabled={busy}>{busy?"Placing order…":"Place order securely"}</button></div><aside className="summary"><h3>Your order</h3>{cart.map(x=><div key={x.id}><span>{x.name} × {x.quantity}</span><b>{money(x.price*x.quantity)}</b></div>)}<hr/><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Shipping</span><b>{shipping?money(shipping):"Free"}</b></div><div className="total"><span>Total</span><b>{money(subtotal+shipping)}</b></div><small className="muted">By placing your order, you agree to our store policies.</small></aside></form></main>
}
function WhatsAppMark(){
 return <svg className="whatsapp-brand-mark" viewBox="0 0 32 32" role="img" aria-label="WhatsApp" xmlns="http://www.w3.org/2000/svg">
  <path fill="currentColor" d="M16 3.1A12.6 12.6 0 0 0 5.2 22.2L3.5 28.8l6.8-1.8A12.7 12.7 0 1 0 16 3.1Zm0 23.1c-1.9 0-3.7-.5-5.3-1.5l-.4-.2-4 1.1 1.1-3.9-.3-.4A10.4 10.4 0 1 1 16 26.2Z"/>
  <path fill="currentColor" d="M12.2 9.6c-.3-.7-.6-.7-.9-.7h-.8c-.3 0-.7.1-1 .5-.4.4-1.3 1.3-1.3 3.1s1.3 3.6 1.5 3.8c.2.3 2.5 4 6.1 5.4 3 .1 3.6.1 4.2-.4.7-.5 1.5-1.2 1.7-1.9.2-.7.2-1.3.1-1.5-.1-.2-.3-.3-.7-.5l-2.4-1.1c-.3-.1-.6-.2-.8.2-.3.4-.9 1.1-1.1 1.3-.2.2-.4.3-.8.1-.4-.2-1.7-.6-3.2-2-.0 0-1.2-1.1-1.4-1.5-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.6.1-.2 0-.5 0-.7l-1.1-2.5Z"/>
 </svg>;
}
function SocialFloaters(){
 const number=(import.meta.env.VITE_WHATSAPP_NUMBER||"918778584743").replace(/\D/g,"");
 const message=encodeURIComponent("Hi ShopWithSona, I would love some help.");
 return createPortal(<div className="sona-social-floaters" aria-label="Connect with ShopWithSona">
  {number&&!number.includes("X")&&<a className="whatsapp-float" href={`https://wa.me/${number}?text=${message}`} target="_blank" rel="noreferrer" aria-label="Chat with ShopWithSona on WhatsApp"><WhatsAppMark/><b>WhatsApp</b></a>}
  <a className="instagram-float" href="https://www.instagram.com/sona_accessorie/" target="_blank" rel="noreferrer" aria-label="Follow ShopWithSona on Instagram" title="Follow us on Instagram"><Instagram size={20}/></a>
 </div>, document.body);
}
function Field({label,name,value,onChange,type="text",required,wide}){return <label className={"form-field "+(wide?"wide":"")}>{label}{required&&" *"}<input name={name} value={value} onChange={onChange} type={type} required={required}/></label>}
function AuthPage(){
 const {login}=useStoreCtx(),nav=useNavigate(),[mode,setMode]=useState("login"),[form,setForm]=useState({name:"",email:"",password:"",phone:""}),[error,setError]=useState("");
 async function submit(e){e.preventDefault();setError("");try{const data=await api(mode==="login"?"/auth/login":"/auth/register",{method:"POST",body:JSON.stringify(form)});login(data);const next=new URLSearchParams(location.search).get("next");nav(data.user.role==="admin"?"/admin":(next||"/account"))}catch(e){setError(e.message)}}
 return <main className="page narrow"><div className="panel auth-panel"><span className="eyebrow">WELCOME TO SHOPWITHSONA</span><h1>{mode==="login"?"Welcome back":"Create your account"}</h1><form onSubmit={submit}>{mode==="register"&&<Field label="Full name" name="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/>}<Field label="Email" name="email" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/><Field label="Password (minimum 8 characters)" name="password" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required/>{mode==="register"&&<Field label="Mobile number" name="phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/>}<button className="btn full">{mode==="login"?"Sign in":"Create account"}</button></form>{error&&<p className="error">{error}</p>}<p className="center">{mode==="login"?"New to ShopWithSona?":"Already have an account?"} <button className="text-btn" onClick={()=>setMode(mode==="login"?"register":"login")}>{mode==="login"?"Create an account":"Sign in"}</button></p></div></main>
}
function Wishlist(){const {wish,toggle,add}=useStoreCtx();return <main className="page"><h1>Your wishlist</h1>{wish.length?<div className="product-grid">{wish.map(p=><article className="product-card" key={p.id}><img src={p.image||fallback}/><div className="product-info"><b>{p.name}</b><div className="price">{money(p.price)}</div><button className="btn small full" onClick={()=>add(p)}>Add to cart</button><button className="text-btn" onClick={()=>toggle(p)}>Remove</button></div></article>)}</div>:<div className="empty"><Heart size={40}/><h2>Your wishlist is empty.</h2><Link className="btn" to="/shop">Discover jewellery</Link></div>}</main>}
function Track(){const [code,setCode]=useState(""),[result,setResult]=useState(null),[error,setError]=useState("");async function search(e){e.preventDefault();setError("");setResult(null);try{setResult(await api(`/orders/track/${encodeURIComponent(code.trim())}`))}catch(e){setError(e.message)}}return <main className="page narrow"><div className="panel"><span className="eyebrow">ORDER UPDATES</span><h1>Track your order</h1><p>Enter the order ID from your confirmation.</p><form onSubmit={search}><Field label="Order ID" name="code" value={code} onChange={e=>setCode(e.target.value)} required/><button className="btn full">Track order</button></form>{error&&<p className="error">{error}</p>}{result&&<div className="tracking"><h2>{result.order_code}</h2><p>Order status: <b>{result.order_status}</b></p><p>Payment: <b>{result.payment_status}</b></p><p className="muted">Placed on {new Date(result.created_at).toLocaleString("en-IN")}</p></div>}</div></main>}
function Account(){
 const {user,logout}=useStoreCtx(),[orders,setOrders]=useState([]),[addresses,setAddresses]=useState([]),[returnStates,setReturnStates]=useState({}),[form,setForm]=useState({label:"Home",recipient_name:"",phone:"",address:"",city:"",state:"Tamil Nadu",pincode:"",is_default:1}),[message,setMessage]=useState("");
 const load=()=>{if(user){api("/orders/mine").then(setOrders).catch(()=>{});api("/addresses").then(setAddresses).catch(()=>{})}};
 useEffect(load,[user]);
 async function addAddress(e){e.preventDefault();setMessage("");try{await api("/addresses",{method:"POST",body:JSON.stringify(form)});setForm({label:"Home",recipient_name:user.name,phone:user.phone||"",address:"",city:"",state:"Tamil Nadu",pincode:"",is_default:0});setMessage("Address saved successfully.");load()}catch(err){setMessage(err.message)}}
 async function removeAddress(id){try{await api(`/addresses/${id}`,{method:"DELETE"});load()}catch(e){setMessage(e.message)}}
 async function makeDefault(id){await api(`/addresses/${id}/default`,{method:"PATCH",body:"{}"});load()}
 async function requestReturn(orderId){const reason=window.prompt("Please tell us why you want to return this order:");if(!reason)return;try{const result=await api(`/orders/${orderId}/return`,{method:"POST",body:JSON.stringify({reason})});setReturnStates(v=>({...v,[orderId]:result.status}));setMessage(result.message);load()}catch(e){setMessage(e.message)}}
 if(!user)return <Info title="Please sign in" text="Sign in to view your account and orders."/>;
 return <main className="page"><div className="shop-head"><div><span className="eyebrow">MY SHOPWITHSONA</span><h1>Hello, {user.name}</h1><p>{user.email}</p></div><button className="btn outline" onClick={logout}>Sign out</button></div>
 <section className="account-section"><h2>My order history</h2>{orders.length?orders.map(o=><article className="order-history-card" key={o.id}><div className="order-history-head"><div><b>{o.order_code}</b><small>Placed {new Date(o.created_at).toLocaleString("en-IN")}</small></div><span className="status">{o.order_status}</span></div><div className="order-history-items">{o.items.map(i=><span key={i.id}>{i.product_name} × {i.quantity}</span>)}</div><p className="order-delivery"><b>Deliver to:</b> {o.customer_name}, {o.phone} · {o.address}, {o.city}, {o.state} – {o.pincode}</p><div className="order-history-foot"><span>Payment: {o.payment_status} · {o.payment_method}</span><b>{money(o.total)}</b><Link className="text-btn" to="/track">Track order</Link>{o.order_status==="Delivered"&&(!o.return_request||o.return_request.status==="Rejected")&&<button className="text-btn" onClick={()=>requestReturn(o.id)}>Request return</button>}{(o.return_request?.status||returnStates[o.id])&&<span className="status">Return: {o.return_request?.status||returnStates[o.id]}</span>}</div></article>):<div className="empty">Your orders will appear here after your first purchase.</div>}</section>
 <section className="account-section"><h2>Saved delivery addresses</h2><div className="saved-address-grid">{addresses.map(a=><article className="saved-address" key={a.id}><div><b>{a.label}</b>{a.is_default===1&&<span className="status">Default</span>}</div><p>{a.recipient_name} · {a.phone}<br/>{a.address}, {a.city}, {a.state} – {a.pincode}</p><div className="address-actions">{!a.is_default&&<button className="text-btn" onClick={()=>makeDefault(a.id)}>Make default</button>}<button className="text-btn danger" onClick={()=>removeAddress(a.id)}>Remove</button></div></article>)}</div>
 <div className="admin-panel address-form-panel"><h3>Add a new address</h3><form className="form-grid" onSubmit={addAddress}><label className="form-field">Address label<select value={form.label} onChange={e=>setForm({...form,label:e.target.value})}><option>Home</option><option>Work</option><option>Other</option></select></label><Field label="Recipient name" value={form.recipient_name} onChange={e=>setForm({...form,recipient_name:e.target.value})} required/><Field label="Phone" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required/><Field label="Address" value={form.address} onChange={e=>setForm({...form,address:e.target.value})} required wide/><Field label="City" value={form.city} onChange={e=>setForm({...form,city:e.target.value})} required/><Field label="State" value={form.state} onChange={e=>setForm({...form,state:e.target.value})} required/><Field label="PIN code" value={form.pincode} onChange={e=>setForm({...form,pincode:e.target.value})} required/><label className="form-field checkbox-field"><input type="checkbox" checked={!!form.is_default} onChange={e=>setForm({...form,is_default:e.target.checked?1:0})}/> Set as default address</label><button className="btn">Save address</button></form>{message&&<p className="muted">{message}</p>}</div></section></main>
}
function Info({title,text}){return <main className="page narrow"><div className="panel"><h1>{title}</h1><p>{text}</p><Link className="btn" to="/shop">Explore jewellery</Link></div></main>}

/* Admin area: protected routes; only a signed-in admin can enter. */
function AdminGate(){const {user,login,logout}=useStoreCtx(),[checking,setChecking]=useState(!!localStorage.getItem("sona_token"));useEffect(()=>{if(!user&&localStorage.getItem("sona_token"))api("/auth/me").then(x=>{save("sona_user",x.user);login({token:localStorage.getItem("sona_token"),user:x.user})}).catch(()=>{}).finally(()=>setChecking(false));else setChecking(false)},[]);if(checking)return <div className="empty">Checking secure session…</div>;if(user?.role!=="admin")return <AdminLogin/>;return <AdminLayout logout={logout}/> }
function AdminLogin(){const {login}=useStoreCtx(),[email,setEmail]=useState("admin@sonaaccessories.in"),[password,setPassword]=useState(""),[error,setError]=useState("");async function go(e){e.preventDefault();try{const d=await api("/auth/login",{method:"POST",body:JSON.stringify({email,password})});if(d.user.role!=="admin")throw Error("This account does not have admin permission.");login(d)}catch(e){setError(e.message)}}return <div className="admin-login"><form className="panel" onSubmit={go}><div className="brand brand-image admin-brand"><img src="/shopwithsona-mark.jpg" alt="ShopWithSona logo"/><span className="wordmark"><span className="wordmark-script">Shop with</span><span className="wordmark-serif">SONA</span></span></div><h1>Admin sign in</h1><Field label="Admin email" value={email} onChange={e=>setEmail(e.target.value)}/><Field label="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)}/>{error&&<p className="error">{error}</p>}<button className="btn full">Sign in securely</button><Link className="text-btn center" to="/">← Back to store</Link></form></div>}
function AdminLayout({logout}){const [tab,setTab]=useState("dashboard");return <div className="admin-shell"><aside className="admin-sidebar"><Link to="/" className="brand light brand-image admin-brand"><img src="/shopwithsona-mark.jpg" alt="ShopWithSona logo"/><span className="wordmark"><span className="wordmark-script">Shop with</span><span className="wordmark-serif">SONA</span></span></Link><p>MANAGEMENT</p>{[[LayoutDashboard,"Dashboard","dashboard"],[ClipboardList,"Orders","orders"],[Boxes,"Products","products"],[Users,"Customers","customers"],[Star,"Reviews","reviews"],[Upload,"Store images","content"]].map(([I,t,k])=><button className={tab===k?"active":""} key={k} onClick={()=>setTab(k)}><I size={18}/>{t}</button>)}<button className="logout" onClick={logout}><LogOut size={18}/>Sign out</button><Link className="store-link" to="/">← View storefront</Link></aside><main className="admin-main"><div className="admin-top"><span>Admin / {tab}</span><b>Administrator</b></div>{tab==="dashboard"?<AdminDashboard/>:tab==="orders"?<AdminOrders/>:tab==="products"?<AdminProducts/>:tab==="customers"?<AdminCustomers/>:tab==="reviews"?<AdminReviews/>:<AdminContent/>}</main></div>}
function AdminDashboard(){const [data,setData]=useState(null);useEffect(()=>{api("/admin/summary").then(setData).catch(()=>{})},[]);if(!data)return <div className="empty">Loading dashboard…</div>;const cards=[[ShoppingBag,"Total orders",data.orders],[ChartNoAxesCombined,"Verified revenue",money(data.revenue)],[Clock,"Pending orders",data.pending],[Users,"Customers",data.customers],[Package,"Active products",data.products],[Boxes,"Low stock items",data.lowStock]];return <><div className="admin-title"><div><span className="eyebrow">STORE OVERVIEW</span><h1>Dashboard</h1></div><span className="status">Live store data</span></div><div className="stats-grid">{cards.map(([I,t,v])=><div className="stat-card" key={t}><I/><span>{t}</span><b>{v}</b></div>)}</div><div className="admin-panel"><h2>Recent orders</h2><OrderTable orders={data.recent}/></div><div className="admin-panel"><h2>Sales by day</h2>{data.sales.length?<div className="sales-bars">{data.sales.map(s=><div key={s.day}><span style={{height:`${Math.max(6,s.total/Math.max(...data.sales.map(x=>x.total),1)*100)}%`}}></span><small>{s.day.slice(5)}</small></div>)}</div>:<p className="muted">Sales will appear here after orders are placed.</p>}</div></>}
function OrderTable({orders}){return <div className="table-wrap"><table><thead><tr><th>Order ID</th><th>Customer</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td>{o.order_code}</td><td>{o.customer_name}</td><td>{money(o.total)}</td><td>{o.payment_status}</td><td><span className="status">{o.order_status}</span></td></tr>)}</tbody></table>{!orders.length&&<p className="muted">No orders yet.</p>}</div>}
function AdminOrders(){const [orders,setOrders]=useState([]),[returns,setReturns]=useState([]),[error,setError]=useState("");const load=()=>{api("/admin/orders").then(setOrders).catch(e=>setError(e.message));api("/admin/returns").then(setReturns).catch(e=>setError(e.message))};useEffect(()=>{load()},[]);async function update(id,body){try{await api(`/admin/orders/${id}`,{method:"PATCH",body:JSON.stringify(body)});load()}catch(e){setError(e.message)}}async function updateReturn(id,status){try{await api(`/admin/returns/${id}`,{method:"PATCH",body:JSON.stringify({status})});load()}catch(e){setError(e.message)}}return <><div className="admin-title"><div><span className="eyebrow">FULFILMENT</span><h1>Orders</h1></div><button className="btn outline" onClick={load}>Refresh</button></div>{error&&<p className="error">{error}</p>}<div className="admin-panel">{orders.map(o=><div className="admin-order" key={o.id}><div><b>{o.order_code} · {o.customer_name}</b><small>{o.phone} · {o.email} · <a className="admin-wa-link" href={`https://wa.me/${(o.phone||"").replace(/\D/g,"")}?text=${encodeURIComponent(`Hi ${o.customer_name}, regarding your Sona order ${o.order_code}.`)}`} target="_blank" rel="noreferrer">WhatsApp customer</a></small><small>{o.address}, {o.city}, {o.state} – {o.pincode}</small>{o.payment_proof&&<a className="proof-preview-link" href={o.payment_proof} target="_blank" rel="noreferrer"><img className="proof-thumb" src={o.payment_proof} alt="Payment proof preview"/> View payment screenshot</a>}<small>{o.items?.map(i=>`${i.product_name} × ${i.quantity}`).join(", ")}</small></div><div><b>{money(o.total)}</b><small>Payment: {o.payment_status}</small><select value={o.order_status} onChange={e=>update(o.id,{orderStatus:e.target.value})}>{["Placed","Processing","Shipped","Delivered","Cancelled"].map(s=><option>{s}</option>)}</select><select value={o.payment_status} onChange={e=>update(o.id,{paymentStatus:e.target.value})}>{["Pending","Verified","Rejected","Refunded"].map(s=><option>{s}</option>)}</select></div></div>)}{!orders.length&&<p className="muted">No orders received yet.</p>}</div><div className="admin-panel"><h2>Customer return requests</h2>{returns.map(r=><div className="admin-order" key={r.id}><div><b>{r.order_code} · {r.customer_name}</b><small>{r.phone} · {money(r.total)}</small><small>Reason: {r.reason}</small><small>Requested: {new Date(r.created_at).toLocaleString("en-IN")}</small>{r.admin_note&&<small>Admin note: {r.admin_note}</small>}</div><div><span className="status">{r.status}</span><select value={r.status} onChange={e=>updateReturn(r.id,e.target.value)}>{["Requested","Approved","Rejected","Completed"].map(v=><option key={v}>{v}</option>)}</select></div></div>)}{!returns.length&&<p className="muted">No return requests yet.</p>}</div></>}
function AdminProducts(){const [products,setProducts]=useState([]),[form,setForm]=useState({name:"",collection:"Women",category:"Earrings",description:"",price:"",compare_price:"",stock:"",featured:"0"}),[files,setFiles]=useState([]),[edit,setEdit]=useState(null),[message,setMessage]=useState("");const load=()=>api("/admin/products").then(setProducts);useEffect(()=>{load()},[]);async function submit(e){e.preventDefault();const fd=new FormData();Object.entries(form).forEach(([k,v])=>fd.append(k,v));files.forEach(f=>fd.append("images",f));try{await api(edit?`/admin/products/${edit}`:"/admin/products",{method:edit?"PUT":"POST",body:fd});setMessage(edit?"Product updated.":"Product added.");setForm({name:"",collection:"Women",category:"Earrings",description:"",price:"",compare_price:"",stock:"",featured:"0"});setFiles([]);setEdit(null);load()}catch(e){setMessage(e.message)}}function startEdit(p){setEdit(p.id);setForm({name:p.name,collection:p.collection||"Women",category:p.category,description:p.description,price:p.price,compare_price:p.compare_price,stock:p.stock,featured:String(p.featured),image:p.image});window.scrollTo({top:0,behavior:"smooth"})}async function remove(id){if(!confirm("Archive this product from the storefront?"))return;await api(`/admin/products/${id}`,{method:"DELETE"});load()}return <><div className="admin-title"><div><span className="eyebrow">CATALOGUE</span><h1>Products</h1></div></div><div className="admin-panel"><h2>{edit?"Edit product":"Add a new product"}</h2><form className="admin-product-form" onSubmit={submit}><Field label="Product name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/><label className="form-field">Collection<select value={form.collection} onChange={e=>setForm({...form,collection:e.target.value,category:(e.target.value==="Women"?"Earrings":e.target.value==="Men"?"Accessories":e.target.value==="Kids"?"Toys":"For Love")})}><option>Women</option><option>Men</option><option>Hamper</option><option>Kids</option></select></label><label className="form-field">Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{(form.collection==="Women"?["Earrings","Chains","Bracelets","Rings","Anklets","Antique Bangles","Antique Ghumka","Dresses"]:form.collection==="Men"?["Earrings","Rings","Chains","Bracelets","Accessories"]:form.collection==="Kids"?["Toys","Dress","Accessories"]:["For Love","Birthday Special","Special Occasion"]).map(c=><option key={c}>{c}</option>)}</select></label><Field label="Price (₹)" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} required/><Field label="Compare price (₹)" value={form.compare_price} onChange={e=>setForm({...form,compare_price:e.target.value})}/><Field label="Stock quantity" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/><label className="form-field">Featured<select value={form.featured} onChange={e=>setForm({...form,featured:e.target.value})}><option value="0">No</option><option value="1">Yes</option></select></label><label className="form-field wide">Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="form-field wide">Product images (select up to 8)<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>setFiles(Array.from(e.target.files||[]).slice(0,8))}/>{files.length>0&&<small>{files.length} image(s) selected</small>}</label><button className="btn">{edit?"Save changes":"Add product"}</button>{edit&&<button type="button" className="btn outline" onClick={()=>{setEdit(null);setForm({name:"",collection:"Women",category:"Earrings",description:"",price:"",compare_price:"",stock:"",featured:"0"})}}>Cancel edit</button>}</form>{message&&<p className="muted">{message}</p>}</div><div className="admin-panel"><h2>Product catalogue</h2><div className="table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.category}</td><td>{money(p.price)}</td><td>{p.stock}</td><td><button className="text-btn" onClick={()=>startEdit(p)}>Edit</button> · <button className="text-btn danger" onClick={()=>remove(p.id)}>Archive</button></td></tr>)}</tbody></table></div></div></>}
function AdminReviews(){
 const [reviews,setReviews]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[busy,setBusy]=useState(0);
 const load=()=>{setLoading(true);api("/admin/reviews").then(setReviews).catch(e=>setError(e.message)).finally(()=>setLoading(false))};
 useEffect(()=>{load()},[]);
 async function moderate(review,approved){setBusy(review.id);setError("");try{await api(`/admin/reviews/${review.id}`,{method:"PATCH",body:JSON.stringify({approved})});load()}catch(e){setError(e.message)}finally{setBusy(0)}}
 async function remove(review){if(!window.confirm("Permanently delete this review?"))return;setBusy(review.id);setError("");try{await api(`/admin/reviews/${review.id}`,{method:"DELETE"});load()}catch(e){setError(e.message)}finally{setBusy(0)}}
 const pending=reviews.filter(r=>!r.approved).length;
 return <><div className="admin-title"><div><span className="eyebrow">CUSTOMER EXPERIENCE</span><h1>Customer reviews</h1><p>Approve reviews before they appear below the FAQ on your storefront.</p></div><button className="btn outline" onClick={load}>Refresh</button></div>
 <div className="review-admin-summary"><b>{reviews.length}</b> total reviews <span>·</span> <b>{pending}</b> awaiting approval <span>·</span> <b>{reviews.length-pending}</b> published</div>
 {error&&<p className="error">{error}</p>}
 {loading?<div className="empty">Loading customer reviews…</div>:!reviews.length?<div className="admin-panel"><p className="muted">No customer reviews have been submitted yet.</p></div>:<div className="admin-review-list">{reviews.map(r=><article className="admin-review-card" key={r.id}>
  <div className="admin-review-top"><div><b>{r.user_name}</b><span className="review-stars">{'★'.repeat(Math.max(1,Math.min(5,Number(r.rating)||1)))}</span></div><span className={r.approved?"status":"status pending"}>{r.approved?"Published":"Pending approval"}</span></div>
  <p>{r.comment}</p><small>{r.product_name||"Product"} · {r.created_at}</small>
  <div className="admin-review-actions">{r.approved?<button className="btn outline" disabled={busy===r.id} onClick={()=>moderate(r,false)}>Hide review</button>:<button className="btn" disabled={busy===r.id} onClick={()=>moderate(r,true)}>Approve & publish</button>}<button className="text-btn danger-text" disabled={busy===r.id} onClick={()=>remove(r)}>Delete</button></div>
 </article>)}</div>}</>;
}
function AdminContent(){
 const [values,setValues]=useState({}),[files,setFiles]=useState({}),[removed,setRemoved]=useState({}),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const fields=[{key:"category_women",label:"Women category image"},{key:"category_men",label:"Men category image"},{key:"category_hamper",label:"Customized Hamper Box image"},{key:"category_kits",label:"Kits category image"},{key:"promo_main",label:"Main promotional banner"},{key:"promo_offer",label:"Offer banner"},{key:"promo_new_arrivals",label:"New arrivals banner"},{key:"hero_promo_1",label:"Top hero banner – slide 1"},{key:"hero_promo_2",label:"Top hero banner – slide 2"},{key:"hero_promo_3",label:"Top hero banner – slide 3"}];
 useEffect(()=>{api("/admin/site-content").then(setValues).catch(e=>setMessage(e.message))},[]);
 function choose(key,file){if(!file)return;setFiles(old=>({...old,[key]:file}));setRemoved(old=>({...old,[key]:false}));setMessage("");}
 function clearImage(key){setFiles(old=>({...old,[key]:null}));setRemoved(old=>({...old,[key]:true}));setMessage("Image removal is pending. Click Save changes to apply it.");}
 async function save(e){e.preventDefault();setBusy(true);setMessage("");const fd=new FormData();Object.entries(files).forEach(([k,f])=>f&&fd.append(k,f));Object.entries(removed).forEach(([k,v])=>{if(v)fd.append(k,"")});try{await api("/admin/site-content",{method:"PUT",body:fd});const next=await api("/admin/site-content");setValues(next);setFiles({});setRemoved({});setMessage("Store images updated successfully.")}catch(e){setMessage(e.message)}finally{setBusy(false)}}
 return <><div className="admin-title"><div><span className="eyebrow">STOREFRONT APPEARANCE</span><h1>Store images</h1><p>Upload, preview, replace or remove category photos and promotional banners.</p></div></div><form className="admin-panel admin-image-manager" onSubmit={save}><div className="admin-image-grid">{fields.map(f=>{const preview=files[f.key]?URL.createObjectURL(files[f.key]):(removed[f.key]?"":values[f.key]);return <div className="admin-image-field" key={f.key}><b>{f.label}</b><div className="admin-image-preview">{preview?<><img src={preview} alt={f.label}/><button type="button" className="admin-image-clear" onClick={()=>clearImage(f.key)} aria-label={`Remove ${f.label}`} title="Remove image"><span>×</span></button></>:<span>No image selected</span>}</div><div className="admin-image-actions"><label className="btn outline small">{files[f.key]?"Choose another":"Choose image"}<input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>choose(f.key,e.target.files?.[0])}/></label>{(files[f.key]||values[f.key])&&!removed[f.key]&&<button type="button" className="text-btn admin-image-remove" onClick={()=>clearImage(f.key)}>Remove</button>}{removed[f.key]&&<span className="admin-image-pending">Removal pending</span>}</div><small>JPG, PNG or WEBP · Max 4 MB</small></div>})}</div><div className="admin-image-save-row"><button className="btn" disabled={busy}>{busy?"Saving…":"Save changes"}</button><span className="muted">Changes appear on the customer website after saving.</span></div>{message&&<p className="muted" role="status">{message}</p>}</form></>
}
function AdminCustomers(){
 const [users,setUsers]=useState([]),[selected,setSelected]=useState(null),[detail,setDetail]=useState(null);
 const load=()=>api("/admin/customers").then(setUsers).catch(()=>{});useEffect(()=>{load()},[]);
 async function inspect(id){if(selected===id){setSelected(null);setDetail(null);return}setSelected(id);try{setDetail(await api(`/admin/customers/${id}`))}catch(e){setDetail({error:e.message})}}
 return <><div className="admin-title"><div><span className="eyebrow">CUSTOMER RELATIONSHIPS</span><h1>Customers</h1><p>Customer profiles, lifetime value and purchase activity.</p></div><button className="btn outline" onClick={load}>Refresh</button></div><div className="admin-panel"><div className="table-wrap"><table><thead><tr><th>Customer</th><th>Email / Phone</th><th>Orders</th><th>Verified spend</th><th>Joined</th><th>Details</th></tr></thead><tbody>{users.map(u=><React.Fragment key={u.id}><tr><td><b>{u.name}</b></td><td>{u.email}<br/>{u.phone||"—"}</td><td>{u.order_count}</td><td>{money(u.lifetime_value)}</td><td>{new Date(u.created_at).toLocaleDateString("en-IN")}</td><td><button className="text-btn" onClick={()=>inspect(u.id)}>{selected===u.id?"Close":"View profile"}</button></td></tr>{selected===u.id&&<tr><td colSpan="6"><div className="customer-detail">{detail?.error||(!detail?"Loading customer…":<><h3>{detail.customer.name} · Purchase history</h3>{detail.addresses.length>0&&<p><b>Saved addresses:</b> {detail.addresses.map(a=>`${a.label}: ${a.address}, ${a.city}`).join(" | ")}</p>}{detail.orders.length?detail.orders.map(o=><div className="customer-order-line" key={o.id}><b>{o.order_code}</b><span>{o.items.map(i=>`${i.product_name} × ${i.quantity}`).join(", ")}</span><span>{money(o.total)} · {o.order_status} · {o.payment_status}</span></div>):<p className="muted">No purchases yet.</p>}</>)}</div></td></tr>}</React.Fragment>)}</tbody></table></div>{!users.length&&<p className="muted">No customers registered yet.</p>}</div></>
}
export default App;