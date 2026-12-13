import axios from 'axios';
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:4000/api'});
api.interceptors.request.use(c=>{const t=localStorage.getItem('screenproof-token');if(t)c.headers.Authorization=`Bearer ${t}`;return c;});
export const errorText=e=>e.response?.data?.error||e.message||'Something went wrong';
