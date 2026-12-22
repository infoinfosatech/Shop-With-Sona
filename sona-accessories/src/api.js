const API = import.meta.env.VITE_API_URL || "";
export async function api(path, options={}) {
 const token=localStorage.getItem("sona_token");
 const headers={...(options.body instanceof FormData?{}:{"Content-Type":"application/json"}),...(token?{Authorization:`Bearer ${token}`}:{}) ,...(options.headers||{})};
 const response=await fetch(`${API}/api${path}`,{...options,headers});
 const data=await response.json().catch(()=>({message:"Unexpected server response."}));
 if(!response.ok)throw new Error(data.message||"Request failed");
 return data;
}
export const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(n)||0);
