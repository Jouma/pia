
import { useState, useEffect } from "react";

// ─── CONSTANTS ──────────────────────────────────────────────────────────────
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const CURRENT_YEAR  = new Date().getFullYear();
const CURRENT_MONTH = new Date().getMonth(); // 0-indexed

const CONTRIBUTION_TYPES = {
  welfare:    { label:"Welfare",    amount:5000, paybill:"400200", account:"01101727474001", color:"#1b5a7a", bg:"#e8f0ff", emoji:"🛡️" },
  investment: { label:"Investment", amount:5000, paybill:"400200", account:"01101727474002", color:"#2d7a1b", bg:"#e8f5e0", emoji:"📈" },
};
const TOTAL_MONTHLY = 10000; // 5000 welfare + 5000 investment

// ─── SEED DATA ───────────────────────────────────────────────────────────────
const SEED_USERS = [
  { id:"u1", name:"Admin User",  email:"admin@pia.org",  phone:"0700000000", password:"admin123", role:"admin",  status:"active",  joinDate:"2024-01-01" },
  { id:"u2", name:"Jane Wanjiku",email:"jane@email.com", phone:"0712345678", password:"pass123",  role:"member", status:"active",  joinDate:"2024-01-15" },
  { id:"u3", name:"Peter Kamau", email:"peter@email.com",phone:"0723456789", password:"pass123",  role:"member", status:"active",  joinDate:"2024-02-01" },
  { id:"u4", name:"Mary Akinyi", email:"mary@email.com", phone:"0734567890", password:"pass123",  role:"member", status:"pending", joinDate:"2024-03-10" },
];

const SEED_CONTRIBUTIONS = [
  // Jane: welfare + investment Jan-Aug 2024
  ...["QHJ7K2L9M3","RKL8M3N4P5","SLM9N4O5Q6","TMN0O5P6R7","UNO1P6Q7S8","VOP2Q7R8T9","WPQ3R8S9U0","XQR4S9T0V1"].map((ref,i)=>({
    id:"jw"+i, userId:"u2", type:"welfare",    amount:5000, month:i, year:2024, mpesaRef:ref, date:"2024-"+String(i+1).padStart(2,"0")+"-05", status:"confirmed"
  })),
  ...["AJW1K3M5N7","BKX2L4N6O8","CLY3M5O7P9","DMZ4N6P8Q0","ENB5O7Q9R1","FOC6P8R0S2","GPD7Q9S1T3","HQE8R0T2U4"].map((ref,i)=>({
    id:"ji"+i, userId:"u2", type:"investment", amount:5000, month:i, year:2024, mpesaRef:ref, date:"2024-"+String(i+1).padStart(2,"0")+"-06", status:"confirmed"
  })),
  // Peter: welfare Jan,Feb,Mar,May,Jul; investment Jan,Feb,Apr,Jun
  { id:"pw0", userId:"u3", type:"welfare",    amount:5000, month:0, year:2024, mpesaRef:"YRS5T0U1W2", date:"2024-01-10", status:"confirmed" },
  { id:"pw1", userId:"u3", type:"welfare",    amount:5000, month:1, year:2024, mpesaRef:"ZST6U1V2X3", date:"2024-02-12", status:"confirmed" },
  { id:"pw2", userId:"u3", type:"welfare",    amount:5000, month:2, year:2024, mpesaRef:"ATU7V2W3Y4", date:"2024-03-08", status:"confirmed" },
  { id:"pw3", userId:"u3", type:"welfare",    amount:5000, month:4, year:2024, mpesaRef:"BUV8W3X4Z5", date:"2024-05-09", status:"confirmed" },
  { id:"pw4", userId:"u3", type:"welfare",    amount:5000, month:6, year:2024, mpesaRef:"CVW9X4Y5A6", date:"2024-07-11", status:"confirmed" },
  { id:"pi0", userId:"u3", type:"investment", amount:5000, month:0, year:2024, mpesaRef:"DWX0Y5Z6B7", date:"2024-01-10", status:"confirmed" },
  { id:"pi1", userId:"u3", type:"investment", amount:5000, month:1, year:2024, mpesaRef:"EXY1Z6A7C8", date:"2024-02-12", status:"confirmed" },
  { id:"pi2", userId:"u3", type:"investment", amount:5000, month:3, year:2024, mpesaRef:"FYZ2A7B8D9", date:"2024-04-15", status:"confirmed" },
  { id:"pi3", userId:"u3", type:"investment", amount:5000, month:5, year:2024, mpesaRef:"GZA3B8C9E0", date:"2024-06-14", status:"confirmed" },
];

const SEED_LOANS = [
  { id:"l1", userId:"u2", amount:50000, date:"2024-06-01", repaidAmount:30000, purpose:"Medical",   status:"active",   requestDate:"2024-05-28", notes:"Surgery at Nairobi Hospital" },
  { id:"l2", userId:"u3", amount:20000, date:"2024-04-15", repaidAmount:20000, purpose:"Education", status:"repaid",   requestDate:"2024-04-10", notes:"University fees" },
  { id:"l3", userId:"u3", amount:30000, date:"",           repaidAmount:0,     purpose:"Business",  status:"pending",  requestDate:"2024-08-20", notes:"Buying stock for my shop" },
];

const SEED_EVENTS = [
  { id:"e1", userId:"u2", type:"hospitalization", description:"Jane admitted to Nairobi Hospital for surgery", date:"2024-07-20", amount:3000 },
  { id:"e2", userId:"u3", type:"bereavement",     description:"Peter lost his father",                         date:"2024-08-10", amount:5000 },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function uid()     { return "x" + Math.random().toString(36).substr(2,9); }
function genRef()  { return Math.random().toString(36).substr(2,10).toUpperCase(); }
function fmtKES(n) { return "KES " + Number(n).toLocaleString(); }
function today()   { return new Date().toISOString().split("T")[0]; }

// ─── STORAGE ─────────────────────────────────────────────────────────────────
async function storageGet(key, fallback) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : fallback; }
  catch { return fallback; }
}
async function storageSet(key, val) {
  try { await window.storage.set(key, JSON.stringify(val)); } catch {}
}

// ─── ICONS ───────────────────────────────────────────────────────────────────
const Icon = ({ name, size=18 }) => {
  const P = {
    dashboard:    "M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10",
    contributions:"M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6",
    users:        "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75",
    report:       "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8",
    welfare:      "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z",
    logout:       "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4 M16 17l5-5-5-5 M21 12H9",
    check:        "M20 6L9 17l-5-5",
    alert:        "M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z M12 9v4 M12 17h.01",
    mpesa:        "M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z M8 12l3 3 5-5",
    plus:         "M12 5v14 M5 12h14",
  };
  const d = P[name] || P.check;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {d.split(" M").map((seg,i)=><path key={i} d={(i===0?"":" M")+seg}/>)}
    </svg>
  );
};

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [users,         setUsers]         = useState([]);
  const [contributions, setContributions] = useState([]);
  const [loans,         setLoans]         = useState([]);
  const [events,        setEvents]        = useState([]);
  const [currentUser,   setCurrentUser]   = useState(null);
  const [page,          setPage]          = useState("login");
  const [loading,       setLoading]       = useState(true);
  const [toast,         setToast]         = useState(null);

  useEffect(()=>{
    (async()=>{
      setUsers        (await storageGet("pia2:users",         SEED_USERS));
      setContributions(await storageGet("pia2:contributions", SEED_CONTRIBUTIONS));
      setLoans        (await storageGet("pia2:loans",         SEED_LOANS));
      setEvents       (await storageGet("pia2:events",        SEED_EVENTS));
      setLoading(false);
    })();
  },[]);

  const showToast = (msg, type="success") => {
    setToast({msg,type}); setTimeout(()=>setToast(null),3500);
  };

  const saveUsers         = async u => { setUsers(u);         await storageSet("pia2:users",u); };
  const saveContributions = async c => { setContributions(c); await storageSet("pia2:contributions",c); };
  const saveLoans         = async l => { setLoans(l);         await storageSet("pia2:loans",l); };
  const saveEvents        = async e => { setEvents(e);        await storageSet("pia2:events",e); };

  const logout = () => { setCurrentUser(null); setPage("login"); };

  if (loading) return (
    <div style={S.splash}>
      <div style={S.splashLogo}>PIA</div>
      <p style={{color:"#a3b98a",fontFamily:"'Outfit',sans-serif"}}>Loading…</p>
    </div>
  );

  return (
    <div style={S.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        input,select,textarea,button{font-family:'Outfit',sans-serif}
        button{cursor:pointer}
        ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-thumb{background:#2d5a1b44;border-radius:3px}
        @keyframes spin{to{transform:rotate(360deg)}}
      `}</style>

      {toast && (
        <div style={{...S.toast,background:toast.type==="error"?"#c0392b":"#2d7a1b"}}>
          {toast.msg}
        </div>
      )}

      {!currentUser
        ? page==="login"
          ? <LoginPage    users={users} setCurrentUser={setCurrentUser} setPage={setPage} showToast={showToast}/>
          : <RegisterPage users={users} saveUsers={saveUsers}           setPage={setPage} showToast={showToast}/>
        : <Shell
            currentUser={currentUser} users={users} contributions={contributions}
            loans={loans} events={events}
            saveUsers={saveUsers} saveContributions={saveContributions}
            saveLoans={saveLoans} saveEvents={saveEvents}
            logout={logout} showToast={showToast}
          />
      }
    </div>
  );
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function LoginPage({users,setCurrentUser,setPage,showToast}) {
  const [email,setEmail]=useState("");
  const [pass, setPass] =useState("");
  const login = () => {
    const u = users.find(x=>x.email===email&&x.password===pass);
    if (!u) return showToast("Invalid credentials","error");
    if (u.status==="suspended") return showToast("Account suspended. Contact admin.","error");
    if (u.status==="pending")   return showToast("Account pending activation. Contact admin.","error");
    setCurrentUser(u);
  };
  return (
    <div style={S.authPage}>
      <div style={S.authCard}>
        <div style={S.authLogo}>PIA</div>
        <div style={S.authSub}>Prosperity In Action</div>
        <h2 style={S.authTitle}>Welcome back</h2>
        <p style={{color:"#6b7a5e",marginBottom:24,fontSize:14}}>Sign in to your member account</p>
        <label style={S.label}>Email Address</label>
        <input style={S.input} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@email.com" onKeyDown={e=>e.key==="Enter"&&login()}/>
        <label style={S.label}>Password</label>
        <input style={S.input} type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&login()}/>
        <button style={S.btnPrimary} onClick={login}>Sign In</button>
        <p style={{textAlign:"center",marginTop:16,fontSize:13,color:"#6b7a5e"}}>
          New member? <span style={S.link} onClick={()=>setPage("register")}>Create account</span>
        </p>
        <div style={S.demoBox}><strong>Demo:</strong> admin@pia.org / admin123 &nbsp;|&nbsp; jane@email.com / pass123</div>
      </div>
    </div>
  );
}

// ─── REGISTER ─────────────────────────────────────────────────────────────────
function RegisterPage({users,saveUsers,setPage,showToast}) {
  const [form,setForm]=useState({name:"",email:"",phone:"",password:"",confirm:""});
  const f=k=>e=>setForm(p=>({...p,[k]:e.target.value}));
  const register = async () => {
    if (!form.name||!form.email||!form.phone||!form.password) return showToast("All fields required","error");
    if (form.password!==form.confirm) return showToast("Passwords don't match","error");
    if (users.find(u=>u.email===form.email)) return showToast("Email already registered","error");
    await saveUsers([...users,{id:uid(),name:form.name,email:form.email,phone:form.phone,password:form.password,role:"member",status:"pending",joinDate:today()}]);
    showToast("Account created! Await admin activation.");
    setPage("login");
  };
  return (
    <div style={S.authPage}>
      <div style={{...S.authCard,maxWidth:440}}>
        <div style={S.authLogo}>PIA</div>
        <h2 style={S.authTitle}>Join Prosperity In Action</h2>
        <p style={{color:"#6b7a5e",marginBottom:24,fontSize:14}}>Create your member account</p>
        {[["name","Full Name","text","Jane Doe"],["email","Email Address","email","you@email.com"],["phone","Phone (M-Pesa)","tel","0712345678"],["password","Password","password","••••••••"],["confirm","Confirm Password","password","••••••••"]].map(([k,lbl,t,ph])=>(
          <div key={k}><label style={S.label}>{lbl}</label><input style={S.input} type={t} value={form[k]} onChange={f(k)} placeholder={ph}/></div>
        ))}
        <button style={S.btnPrimary} onClick={register}>Create Account</button>
        <p style={{textAlign:"center",marginTop:16,fontSize:13,color:"#6b7a5e"}}>
          Already a member? <span style={S.link} onClick={()=>setPage("login")}>Sign in</span>
        </p>
        <p style={{fontSize:12,color:"#9aaa8a",textAlign:"center",marginTop:8}}>Your account will be activated by an administrator</p>
      </div>
    </div>
  );
}

// ─── APP SHELL ────────────────────────────────────────────────────────────────
function Shell({currentUser,users,contributions,loans,events,saveUsers,saveContributions,saveLoans,saveEvents,logout,showToast}) {
  const [page,setPage]=useState("dashboard");
  const isAdmin = currentUser.role==="admin";

  const nav = [
    {id:"dashboard",    label:"Dashboard",    icon:"dashboard"},
    {id:"contributions",label:"Contributions",icon:"contributions"},
    ...(isAdmin?[{id:"members",label:"Members",icon:"users"}]:[]),
    {id:"report",  label:"Reports", icon:"report"},
    {id:"welfare", label:"Welfare", icon:"welfare"},
    ...(isAdmin?[{id:"mpesa",label:"M-Pesa Sim",icon:"mpesa"}]:[]),
  ];

  const myContribs = isAdmin ? contributions : contributions.filter(c=>c.userId===currentUser.id);

  return (
    <div style={S.shell}>
      <aside style={S.sidebar}>
        <div style={S.sidebarLogo}>
          <span style={S.logoText}>PIA</span>
          <span style={S.logoSub}>Prosperity In Action</span>
        </div>
        <nav style={{flex:1}}>
          {nav.map(item=>(
            <button key={item.id}
              style={{...S.navItem,...(page===item.id?S.navActive:{})}}
              onClick={()=>setPage(item.id)}>
              <Icon name={item.icon} size={16}/> {item.label}
            </button>
          ))}
        </nav>
        <div style={S.sidebarUser}>
          <Av name={currentUser.name}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13,fontWeight:600,color:"#e8f0e0",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{currentUser.name}</div>
            <div style={{fontSize:11,color:"#7a9a6a"}}>{isAdmin?"Administrator":"Member"}</div>
          </div>
          <button style={S.logoutBtn} onClick={logout} title="Sign out"><Icon name="logout" size={14}/></button>
        </div>
      </aside>

      <main style={S.main}>
        {page==="dashboard"     && <Dashboard     currentUser={currentUser} users={users} contributions={contributions} loans={loans} isAdmin={isAdmin}/>}
        {page==="contributions" && <ContribsPage  currentUser={currentUser} users={users} contributions={myContribs} isAdmin={isAdmin}/>}
        {page==="members"  && isAdmin && <MembersPage  users={users} saveUsers={saveUsers} contributions={contributions} showToast={showToast}/>}
        {page==="report"        && <ReportPage    currentUser={currentUser} users={users} contributions={myContribs} isAdmin={isAdmin}/>}
        {page==="welfare"       && <WelfarePage   currentUser={currentUser} users={users} loans={loans} events={events} saveLoans={saveLoans} saveEvents={saveEvents} showToast={showToast} isAdmin={isAdmin}/>}
        {page==="mpesa"    && isAdmin && <MpesaSimPage users={users} contributions={contributions} saveContributions={saveContributions} showToast={showToast}/>}
      </main>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({currentUser,users,contributions,loans,isAdmin}) {

  const memberStats = userId => {
    const yearC   = contributions.filter(c=>c.userId===userId && c.year===CURRENT_YEAR);
    const wPaid   = yearC.filter(c=>c.type==="welfare").map(c=>c.month);
    const iPaid   = yearC.filter(c=>c.type==="investment").map(c=>c.month);
    const expected= Array.from({length:CURRENT_MONTH+1},(_,i)=>i);
    const fullPaid   = expected.filter(m=>wPaid.includes(m)&&iPaid.includes(m));
    const pendingFull= expected.filter(m=>!wPaid.includes(m)||!iPaid.includes(m));
    const wPaidThis  = wPaid.includes(CURRENT_MONTH);
    const iPaidThis  = iPaid.includes(CURRENT_MONTH);
    const totalSaved = contributions.filter(c=>c.userId===userId).reduce((s,c)=>s+c.amount,0);
    return { wPaid, iPaid, fullPaid, pendingFull, wPaidThis, iPaidThis, totalSaved };
  };

  const totalFund     = contributions.reduce((s,c)=>s+c.amount,0);
  const activeMembers = users.filter(u=>u.role==="member"&&u.status==="active").length;
  const pendingCount  = users.filter(u=>u.status==="pending").length;
  const activeLoans   = loans.filter(l=>l.status==="active").reduce((s,l)=>s+l.amount,0);
  const thisMonthAll  = contributions.filter(c=>c.month===CURRENT_MONTH&&c.year===CURRENT_YEAR);

  if (isAdmin) {
    return (
      <div style={S.page}>
        <Header title="Admin Dashboard" sub={MONTHS[CURRENT_MONTH]+" "+CURRENT_YEAR+" Overview"}/>
        <div style={S.statsGrid}>
          <StatCard label="Total Fund"          value={fmtKES(totalFund)}      sub="All contributions"                color="#2d7a1b"/>
          <StatCard label="Active Members"       value={activeMembers}          sub={pendingCount+" pending activation"}color="#1b5a7a"/>
          <StatCard label="Active Loans"         value={fmtKES(activeLoans)}    sub="Outstanding balance"              color="#7a5a1b"/>
          <StatCard label="Payments This Month"  value={thisMonthAll.length}    sub={"of "+(activeMembers*2)+" expected"}color="#5a1b7a"/>
        </div>

        <h3 style={S.secTitle}>Member Compliance — {MONTHS[CURRENT_MONTH]} {CURRENT_YEAR}</h3>
        <div style={S.card}>
          {users.filter(u=>u.role==="member").map(u=>{
            const st  = memberStats(u.id);
            const pct = CURRENT_MONTH===0?100:Math.round((st.fullPaid.length/(CURRENT_MONTH+1))*100);
            return (
              <div key={u.id} style={S.row}>
                <Av name={u.name}/>
                <div style={{flex:1}}>
                  <div style={{fontWeight:600,fontSize:14,color:"#1a2e0e"}}>{u.name}</div>
                  <div style={{fontSize:12,color:"#6b7a5e"}}>{u.phone}</div>
                </div>
                <div style={{display:"flex",gap:6}}>
                  <span style={{...S.badge,background:st.wPaidThis?"#e8f5e0":"#fde8e8",color:st.wPaidThis?"#2d7a1b":"#c0392b"}}>🛡️ {st.wPaidThis?"Paid":"Due"}</span>
                  <span style={{...S.badge,background:st.iPaidThis?"#e8f5e0":"#fde8e8",color:st.iPaidThis?"#2d7a1b":"#c0392b"}}>📈 {st.iPaidThis?"Paid":"Due"}</span>
                </div>
                <div style={{textAlign:"center",minWidth:70}}>
                  <div style={{fontSize:13,fontWeight:700,color:pct===100?"#2d7a1b":pct>=60?"#7a6a1b":"#c0392b"}}>{pct}%</div>
                  <div style={{fontSize:11,color:"#6b7a5e"}}>compliance</div>
                </div>
                <div style={{textAlign:"right",minWidth:80}}>
                  <div style={{fontSize:13,fontWeight:700,fontFamily:"'DM Mono'"}}>{fmtKES(st.totalSaved)}</div>
                  <div style={{fontSize:11,color:"#6b7a5e"}}>saved</div>
                </div>
                <span style={{...S.badge,background:u.status==="active"?"#e8f5e0":u.status==="pending"?"#fff3cd":"#fde8e8",color:u.status==="active"?"#2d7a1b":u.status==="pending"?"#7a5a1b":"#c0392b"}}>{u.status}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Member Dashboard ──────────────────────────────────────────────────────
  const st  = memberStats(currentUser.id);
  const pct = CURRENT_MONTH===0?100:Math.round((st.fullPaid.length/(CURRENT_MONTH+1))*100);

  return (
    <div style={S.page}>
      <Header title={"Welcome, "+currentUser.name.split(" ")[0]+"! 👋"} sub={MONTHS[CURRENT_MONTH]+" "+CURRENT_YEAR}/>

      <div style={S.statsGrid}>
        <StatCard label="Total Saved"  value={fmtKES(st.totalSaved)}               sub="Lifetime contributions"         color="#2d7a1b"/>
        <StatCard label="This Year"    value={fmtKES(st.fullPaid.length*TOTAL_MONTHLY)} sub={st.fullPaid.length+" full months"} color="#1b5a7a"/>
        <StatCard label="Compliance"   value={pct+"%"}                              sub="Both contributions rate"        color={pct===100?"#2d7a1b":pct>=60?"#7a6a1b":"#c0392b"}/>
        <StatCard label="Months Due"   value={st.pendingFull.length}                sub="With missing payment(s)"        color={st.pendingFull.length===0?"#2d7a1b":"#c0392b"}/>
      </div>

      {/* This month — two payment status cards */}
      <h3 style={S.secTitle}>This Month — {MONTHS[CURRENT_MONTH]} {CURRENT_YEAR}</h3>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
        {Object.entries(CONTRIBUTION_TYPES).map(([key,ct])=>{
          const paid = key==="welfare" ? st.wPaidThis : st.iPaidThis;
          return (
            <div key={key} style={{...S.card,borderLeft:"4px solid "+(paid?"#2d7a1b":"#f39c12"),display:"flex",alignItems:"center",gap:12,padding:16,marginBottom:0}}>
              <div style={{fontSize:28}}>{ct.emoji}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:15,color:"#1a2e0e"}}>{ct.label} Contribution</div>
                <div style={{fontSize:12,color:"#6b7a5e",marginTop:2}}>{fmtKES(ct.amount)} · Paybill {ct.paybill}</div>
                <div style={{fontSize:11,fontFamily:"'DM Mono'",color:"#888",marginTop:1}}>Acc: {ct.account}</div>
              </div>
              <span style={{...S.badge,background:paid?"#e8f5e0":"#fff3cd",color:paid?"#2d7a1b":"#7a5a1b",fontSize:13,padding:"6px 12px"}}>{paid?"✓ Paid":"⏳ Pending"}</span>
            </div>
          );
        })}
      </div>

      {st.pendingFull.length>0 && (
        <div style={{...S.alertBox,background:"#fde8e8",borderColor:"#c0392b",marginBottom:16}}>
          <Icon name="alert" size={20}/>
          <div>
            <div style={{fontWeight:600,color:"#7a1b0e"}}>Pending: {st.pendingFull.map(m=>MONTHS[m]).join(", ")}</div>
            <div style={{fontSize:13,color:"#6b7a5e",marginTop:2}}>Please make payments for pending months. Each month requires both Welfare (🛡️) and Investment (📈) payments.</div>
          </div>
        </div>
      )}

      {/* Monthly grid */}
      <h3 style={S.secTitle}>{CURRENT_YEAR} Monthly Status</h3>
      <div style={S.card}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:8}}>
          {MONTHS.slice(0,CURRENT_MONTH+1).map((m,i)=>{
            const w=st.wPaid.includes(i), inv=st.iPaid.includes(i), full=w&&inv;
            return (
              <div key={m} style={{textAlign:"center",padding:"10px 4px",borderRadius:8,background:full?"#e8f5e0":w||inv?"#fff8e1":"#fde8e8",border:"1px solid "+(full?"#b8e0a8":w||inv?"#ffe08a":"#f0b8b8")}}>
                <div style={{fontSize:11,color:"#6b7a5e",marginBottom:3}}>{m}</div>
                <div style={{fontSize:13}}>{w?"🛡️":"⬜"}{inv?"📈":"⬜"}</div>
              </div>
            );
          })}
        </div>
        <div style={{marginTop:10,fontSize:11,color:"#9aaa8a"}}>🛡️ Welfare paid &nbsp;·&nbsp; 📈 Investment paid &nbsp;·&nbsp; ⬜ Not paid</div>
      </div>

      <HowToPay/>
    </div>
  );
}

// ─── HOW TO PAY (shared component) ───────────────────────────────────────────
function HowToPay() {
  return (
    <>
      <h3 style={S.secTitle}>How to Pay via M-Pesa</h3>
      <div style={{...S.card,background:"#f4faf0"}}>
        <p style={{fontSize:13,color:"#3a5a2e",marginBottom:14,lineHeight:1.7}}>
          Each month you must make <strong>two separate M-Pesa payments</strong> — one for Welfare and one for Investment — both to <strong>Paybill 400200</strong>. Use the exact account numbers below.
        </p>
        <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
          {/* Steps */}
          <div style={{flex:"1 1 200px"}}>
            <div style={{fontWeight:700,color:"#1a2e0e",marginBottom:10,fontSize:14}}>Payment Steps</div>
            {["Go to M-Pesa menu","Select 'Lipa na M-Pesa'","Select 'Pay Bill'","Enter Business No: 400200","Enter Account No (see right)","Enter Amount: KES 500","Enter M-Pesa PIN and confirm","Repeat steps for 2nd payment"].map((s,i)=>(
              <div key={i} style={{fontSize:13,color:"#3a5a2e",marginBottom:5,display:"flex",gap:8}}>
                <span style={{color:"#2d7a1b",fontWeight:700,minWidth:18}}>{i+1}.</span>{s}
              </div>
            ))}
          </div>
          {/* Two account cards */}
          <div style={{flex:"1 1 300px",display:"flex",gap:12,flexWrap:"wrap"}}>
            {Object.entries(CONTRIBUTION_TYPES).map(([key,ct])=>(
              <div key={key} style={{flex:1,minWidth:140,background:"#fff",borderRadius:12,padding:16,textAlign:"center",border:"2px solid "+ct.color+"33",boxShadow:"0 1px 6px rgba(0,0,0,0.06)"}}>
                <div style={{fontSize:28,marginBottom:6}}>{ct.emoji}</div>
                <div style={{fontSize:11,fontWeight:700,color:ct.color,textTransform:"uppercase",letterSpacing:1,marginBottom:10}}>{ct.label} Contribution</div>
                <div style={{fontSize:11,color:"#6b7a5e"}}>Paybill Number</div>
                <div style={{fontSize:24,fontWeight:800,color:"#1a2e0e",fontFamily:"'DM Mono'",margin:"2px 0 8px"}}>{ct.paybill}</div>
                <div style={{fontSize:11,color:"#6b7a5e"}}>Account Number</div>
                <div style={{fontSize:13,fontWeight:700,color:ct.color,fontFamily:"'DM Mono'",margin:"2px 0 10px",wordBreak:"break-all"}}>{ct.account}</div>
                <div style={{background:ct.bg,borderRadius:6,padding:"5px 8px",fontSize:13,fontWeight:700,color:ct.color}}>KES {ct.amount} / month</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{marginTop:14,background:"#fff3cd",borderRadius:8,padding:"10px 14px",fontSize:12,color:"#7a5a1b",lineHeight:1.6}}>
          ⚠️ <strong>Important:</strong> Use the exact account numbers above for each payment type. Both payments are required every month to be fully compliant. Your total monthly contribution is <strong>KES 10,000</strong> (KES 5,000 each).
        </div>
      </div>
    </>
  );
}

// ─── CONTRIBUTIONS PAGE ───────────────────────────────────────────────────────
function ContribsPage({currentUser,users,contributions,isAdmin}) {
  const [filterYear, setFilterYear] = useState(String(CURRENT_YEAR));
  const [filterMonth,setFilterMonth] = useState("all");  // "all" or 0-11
  const [filterUser, setFilterUser]  = useState("all");

  const getName = id => users.find(u=>u.id===id)?.name || "Unknown";
  const WCT = CONTRIBUTION_TYPES.welfare;
  const ICT = CONTRIBUTION_TYPES.investment;

  // Determine which users to show rows for
  const relevantUsers = isAdmin
    ? users.filter(u => u.role==="member" && (filterUser==="all" || u.id===filterUser))
    : [currentUser];

  // Which months to show — either a single month or all months in the year
  const monthsToShow = filterMonth==="all"
    ? Array.from({length:12},(_,i)=>i)
    : [Number(filterMonth)];

  // Build one row per user × month that has at least one contribution
  const rows = [];
  for (const u of relevantUsers) {
    for (const m of monthsToShow) {
      const w   = contributions.find(c=>c.userId===u.id&&c.type==="welfare"   &&c.month===m&&String(c.year)===filterYear);
      const inv = contributions.find(c=>c.userId===u.id&&c.type==="investment"&&c.month===m&&String(c.year)===filterYear);
      if (!w && !inv) continue; // skip months with nothing at all
      const total = (w?w.amount:0)+(inv?inv.amount:0);
      const full  = !!w && !!inv;
      const partial = (!!w||!!inv)&&!full;
      rows.push({u, m, w, inv, total, full, partial});
    }
  }

  // Sort: most recent month first, then by name
  rows.sort((a,b)=> b.m - a.m || a.u.name.localeCompare(b.u.name));

  const grandTotal   = rows.reduce((s,r)=>s+r.total, 0);
  const wGrand       = rows.reduce((s,r)=>s+(r.w?r.w.amount:0), 0);
  const iGrand       = rows.reduce((s,r)=>s+(r.inv?r.inv.amount:0), 0);

  // colspan count for empty state
  const colCount = isAdmin ? 9 : 7;

  return (
    <div style={S.page}>
      <Header
        title={isAdmin?"All Contributions":"My Contributions"}
        sub="One row per member per month — Welfare + Investment combined"
      />

      {/* ── Filters bar ── */}
      <div style={{display:"flex",gap:10,marginBottom:20,flexWrap:"wrap",alignItems:"center"}}>
        {/* Year */}
        <div style={{display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:12,fontWeight:600,color:"#6b7a5e"}}>Year</span>
          <select style={S.select} value={filterYear} onChange={e=>setFilterYear(e.target.value)}>
            {[2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        {/* Month */}
        <div style={{display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:12,fontWeight:600,color:"#6b7a5e"}}>Month</span>
          <select style={S.select} value={filterMonth} onChange={e=>setFilterMonth(e.target.value)}>
            <option value="all">All Months</option>
            {MONTHS.map((m,i)=><option key={i} value={i}>{m}</option>)}
          </select>
        </div>
        {/* Member (admin only) */}
        {isAdmin && (
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:12,fontWeight:600,color:"#6b7a5e"}}>Member</span>
            <select style={S.select} value={filterUser} onChange={e=>setFilterUser(e.target.value)}>
              <option value="all">All Members</option>
              {users.filter(u=>u.role==="member").map(u=>(
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        )}
        {/* Summary pill */}
        <div style={{marginLeft:"auto",display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
          <span style={{fontSize:12,color:"#6b7a5e"}}>{rows.length} row{rows.length!==1?"s":""}</span>
          <span style={{background:"#e8f0ff",color:"#1b5a7a",borderRadius:8,padding:"4px 12px",fontSize:13,fontWeight:700,fontFamily:"'DM Mono'"}}>
            🛡️ {fmtKES(wGrand)}
          </span>
          <span style={{background:"#e8f5e0",color:"#2d7a1b",borderRadius:8,padding:"4px 12px",fontSize:13,fontWeight:700,fontFamily:"'DM Mono'"}}>
            📈 {fmtKES(iGrand)}
          </span>
          <span style={{background:"#1a3d0a",color:"#7aff4a",borderRadius:8,padding:"4px 14px",fontSize:13,fontWeight:800,fontFamily:"'DM Mono'"}}>
            ∑ {fmtKES(grandTotal)}
          </span>
        </div>
      </div>

      {/* ── Table ── */}
      <div style={{...S.card,padding:0,overflow:"hidden"}}>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{background:"#f4f8f0",borderBottom:"2px solid #d8e8d0"}}>
              {isAdmin && <th style={{...S.th,paddingLeft:20}}>#</th>}
              {isAdmin && <th style={S.th}>Member</th>}
              <th style={S.th}>Month</th>
              {/* Welfare sub-columns */}
              <th style={{...S.th,color:"#1b5a7a"}}>🛡️ Welfare</th>
              <th style={{...S.th,color:"#1b5a7a",fontSize:10}}>Welfare Ref</th>
              {/* Investment sub-columns */}
              <th style={{...S.th,color:"#2d7a1b"}}>📈 Investment</th>
              <th style={{...S.th,color:"#2d7a1b",fontSize:10}}>Investment Ref</th>
              {/* Total + status */}
              <th style={{...S.th,textAlign:"right",paddingRight:20}}>Total</th>
              <th style={S.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length===0 && (
              <tr>
                <td colSpan={colCount} style={{textAlign:"center",padding:40,color:"#9aaa8a"}}>
                  <div style={{fontSize:28,marginBottom:8}}>📭</div>
                  No contributions found for the selected filters
                </td>
              </tr>
            )}
            {rows.map(({u,m,w,inv,total,full,partial},idx)=>{
              const rowBg = full?"#fafffa":partial?"#fffdf0":idx%2===0?"#fff":"#fdfdfc";
              return (
                <tr key={u.id+"-"+m} style={{borderBottom:"1px solid #edf2e8",background:rowBg}}>
                  {isAdmin && (
                    <td style={{...S.td,paddingLeft:20,color:"#9aaa8a",fontSize:12,width:32}}>{idx+1}</td>
                  )}
                  {isAdmin && (
                    <td style={S.td}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <Av name={u.name}/>
                        <div>
                          <div style={{fontWeight:600,fontSize:13,color:"#1a2e0e"}}>{u.name}</div>
                          <div style={{fontSize:11,color:"#9aaa8a",fontFamily:"'DM Mono'"}}>{u.phone}</div>
                        </div>
                      </div>
                    </td>
                  )}
                  {/* Month */}
                  <td style={S.td}>
                    <span style={{fontWeight:700,fontSize:13,color:"#1a2e0e"}}>{MONTHS[m]}</span>
                    <span style={{fontSize:11,color:"#9aaa8a",marginLeft:4}}>{filterYear}</span>
                  </td>
                  {/* Welfare amount */}
                  <td style={S.td}>
                    {w
                      ? <span style={{fontFamily:"'DM Mono'",fontWeight:700,color:"#1b5a7a"}}>{fmtKES(w.amount)}</span>
                      : <span style={{color:"#d0d8cc",fontSize:13}}>—</span>
                    }
                  </td>
                  {/* Welfare ref */}
                  <td style={S.td}>
                    <span style={{fontFamily:"'DM Mono'",fontSize:11,color:"#6b7a5e"}}>{w?.mpesaRef||"—"}</span>
                    {w && <div style={{fontSize:10,color:"#b0baa8"}}>{w.date}</div>}
                  </td>
                  {/* Investment amount */}
                  <td style={S.td}>
                    {inv
                      ? <span style={{fontFamily:"'DM Mono'",fontWeight:700,color:"#2d7a1b"}}>{fmtKES(inv.amount)}</span>
                      : <span style={{color:"#d0d8cc",fontSize:13}}>—</span>
                    }
                  </td>
                  {/* Investment ref */}
                  <td style={S.td}>
                    <span style={{fontFamily:"'DM Mono'",fontSize:11,color:"#6b7a5e"}}>{inv?.mpesaRef||"—"}</span>
                    {inv && <div style={{fontSize:10,color:"#b0baa8"}}>{inv.date}</div>}
                  </td>
                  {/* Total */}
                  <td style={{...S.td,textAlign:"right",paddingRight:20}}>
                    <span style={{fontFamily:"'DM Mono'",fontWeight:800,fontSize:14,color:full?"#2d7a1b":partial?"#7a6a1b":"#ccc"}}>
                      {fmtKES(total)}
                    </span>
                  </td>
                  {/* Status */}
                  <td style={S.td}>
                    {full
                      ? <span style={{...S.badge,background:"#e8f5e0",color:"#2d7a1b"}}>✓ Full</span>
                      : partial
                        ? <span style={{...S.badge,background:"#fff3cd",color:"#7a5a1b"}}>⚡ Partial</span>
                        : <span style={{...S.badge,background:"#fde8e8",color:"#c0392b"}}>✗ Incomplete</span>
                    }
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* ── Footer totals ── */}
          {rows.length>0 && (
            <tfoot>
              <tr style={{borderTop:"2px solid #d8e8d0",background:"#f0f8e8"}}>
                {isAdmin && <td style={{...S.td,paddingLeft:20}}/>}
                {isAdmin && (
                  <td style={{...S.td,fontWeight:700,color:"#1a2e0e",fontSize:13}}>
                    TOTALS
                  </td>
                )}
                <td style={{...S.td,fontWeight:700,color:"#6b7a5e",fontSize:12}}>
                  {rows.length} row{rows.length!==1?"s":""}
                </td>
                <td style={S.td}>
                  <span style={{fontFamily:"'DM Mono'",fontWeight:800,color:"#1b5a7a"}}>{fmtKES(wGrand)}</span>
                  <div style={{fontSize:10,color:"#6b7a5e"}}>{rows.filter(r=>r.w).length} payments</div>
                </td>
                <td style={S.td}/>
                <td style={S.td}>
                  <span style={{fontFamily:"'DM Mono'",fontWeight:800,color:"#2d7a1b"}}>{fmtKES(iGrand)}</span>
                  <div style={{fontSize:10,color:"#6b7a5e"}}>{rows.filter(r=>r.inv).length} payments</div>
                </td>
                <td style={S.td}/>
                <td style={{...S.td,textAlign:"right",paddingRight:20}}>
                  <span style={{fontFamily:"'DM Mono'",fontWeight:800,fontSize:16,color:"#1a2e0e"}}>{fmtKES(grandTotal)}</span>
                </td>
                <td style={S.td}>
                  <span style={{...S.badge,background:"#1a3d0a",color:"#7aff4a"}}>
                    {rows.filter(r=>r.full).length}/{rows.length} full
                  </span>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

// ─── MEMBERS PAGE ─────────────────────────────────────────────────────────────
function MembersPage({users,saveUsers,contributions,showToast}) {
  const [search,setSearch]=useState("");
  const filtered = users.filter(u=>u.name.toLowerCase().includes(search.toLowerCase())||u.email.includes(search));
  const toggle = async u => {
    const ns = u.status==="active"?"suspended":u.status==="suspended"?"active":u.status==="pending"?"active":"suspended";
    await saveUsers(users.map(x=>x.id===u.id?{...x,status:ns}:x));
    showToast(u.name+" status changed to "+ns);
  };
  const saved = id => contributions.filter(c=>c.userId===id).reduce((s,c)=>s+c.amount,0);
  return (
    <div style={S.page}>
      <Header title="Member Management" sub="Activate, suspend, and manage members"/>
      <div style={{marginBottom:16}}>
        <input style={S.input} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or email…"/>
      </div>
      <div style={S.card}>
        {filtered.map(u=>(
          <div key={u.id} style={S.row}>
            <Av name={u.name}/>
            <div style={{flex:1}}>
              <div style={{fontWeight:600,fontSize:14,color:"#1a2e0e"}}>
                {u.name} {u.role==="admin"&&<span style={{fontSize:11,background:"#e8f0ff",color:"#3050cc",padding:"1px 6px",borderRadius:4,marginLeft:4}}>Admin</span>}
              </div>
              <div style={{fontSize:12,color:"#6b7a5e"}}>{u.email} · {u.phone}</div>
              <div style={{fontSize:11,color:"#9aaa8a"}}>Joined: {u.joinDate}</div>
            </div>
            <div style={{textAlign:"center",minWidth:80}}>
              <div style={{fontSize:13,fontWeight:700,fontFamily:"'DM Mono'"}}>{fmtKES(saved(u.id))}</div>
              <div style={{fontSize:11,color:"#6b7a5e"}}>contributed</div>
            </div>
            <span style={{...S.badge,background:u.status==="active"?"#e8f5e0":u.status==="pending"?"#fff3cd":"#fde8e8",color:u.status==="active"?"#2d7a1b":u.status==="pending"?"#7a5a1b":"#c0392b"}}>{u.status}</span>
            {u.role!=="admin"&&(
              <button style={{...S.btnSm,background:u.status==="active"?"#fde8e8":"#e8f5e0",color:u.status==="active"?"#c0392b":"#2d7a1b"}} onClick={()=>toggle(u)}>
                {u.status==="active"?"Suspend":u.status==="pending"?"Activate":"Reactivate"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── REPORT PAGE ──────────────────────────────────────────────────────────────
function ReportPage({currentUser,users,contributions,isAdmin}) {
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [year,  setYear]  = useState(CURRENT_YEAR);

  const W  = CONTRIBUTION_TYPES.welfare.amount;    // 5000
  const IV = CONTRIBUTION_TYPES.investment.amount; // 5000

  // All contributions for selected month/year
  const mc      = contributions.filter(c => c.month === month && c.year === year);
  const wC      = mc.filter(c => c.type === "welfare");
  const iC      = mc.filter(c => c.type === "investment");
  const allMembers = users.filter(u => u.role === "member");
  const active     = users.filter(u => u.role === "member" && u.status === "active");

  const wTotal    = wC.reduce((s,c) => s+c.amount, 0);
  const iTotal    = iC.reduce((s,c) => s+c.amount, 0);
  const collected = wTotal + iTotal;
  const expected  = active.length * TOTAL_MONTHLY;
  const rate      = active.length === 0 ? 0 : Math.round(((wC.length + iC.length) / (active.length * 2)) * 100);

  // Per-member row data (used in both admin and member view)
  const rowFor = u => {
    const w   = wC.find(c => c.userId === u.id);
    const inv = iC.find(c => c.userId === u.id);
    const total = (w ? w.amount : 0) + (inv ? inv.amount : 0);
    const full  = !!w && !!inv;
    const partial = (!!w || !!inv) && !full;
    return { w, inv, total, full, partial };
  };

  // Member view — just their own row
  const myRow = rowFor(currentUser);

  return (
    <div style={S.page}>
      <Header title="Contributions Report" sub="Monthly aggregated view — one row per member"/>

      {/* ── Filters ── */}
      <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:20,flexWrap:"wrap"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:13,color:"#6b7a5e",fontWeight:600}}>Month:</span>
          <select style={S.select} value={month} onChange={e=>setMonth(Number(e.target.value))}>
            {MONTHS.map((m,i)=><option key={i} value={i}>{m}</option>)}
          </select>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:13,color:"#6b7a5e",fontWeight:600}}>Year:</span>
          <select style={S.select} value={year} onChange={e=>setYear(Number(e.target.value))}>
            {[2024,2025,2026].map(y=><option key={y}>{y}</option>)}
          </select>
        </div>
        <div style={{marginLeft:"auto",background:"#f0f8e8",borderRadius:8,padding:"6px 14px",fontSize:13,color:"#2d7a1b",fontWeight:600,border:"1px solid #c8e8a8"}}>
          📅 {MONTHS[month]} {year}
        </div>
      </div>

      {/* ── Banner ── */}
      <div style={{...S.card,background:"linear-gradient(135deg,#1a3d0a,#2d6b1b)",color:"#fff",marginBottom:20}}>
        <div style={{textAlign:"center",padding:"8px 0 14px"}}>
          <div style={{fontSize:11,opacity:0.55,letterSpacing:2,textTransform:"uppercase"}}>Prosperity In Action</div>
          <h2 style={{fontSize:22,fontWeight:800,margin:"8px 0 2px"}}>{MONTHS[month]} {year} — Contribution Report</h2>
          <div style={{fontSize:11,opacity:0.45}}>Generated {today()}</div>
        </div>
        {isAdmin ? (
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginTop:4}}>
            {[
              ["Total Collected", fmtKES(collected)],
              ["🛡️ Welfare",     fmtKES(wTotal)+" / "+wC.length+" members"],
              ["📈 Investment",  fmtKES(iTotal)+" / "+iC.length+" members"],
              ["Collection Rate",rate+"%"],
            ].map(([lbl,val])=>(
              <div key={lbl} style={{background:"rgba(255,255,255,0.1)",borderRadius:8,padding:12,textAlign:"center"}}>
                <div style={{fontSize:10,opacity:0.65,marginBottom:4,textTransform:"uppercase",letterSpacing:0.5}}>{lbl}</div>
                <div style={{fontSize:16,fontWeight:800,fontFamily:"'DM Mono'"}}>{val}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginTop:4}}>
            {[
              ["🛡️ Welfare",    myRow.w   ? fmtKES(myRow.w.amount)+" ✓"  : "Not Paid"],
              ["📈 Investment", myRow.inv ? fmtKES(myRow.inv.amount)+" ✓" : "Not Paid"],
              ["Total",         fmtKES(myRow.total)],
            ].map(([lbl,val])=>(
              <div key={lbl} style={{background:"rgba(255,255,255,0.1)",borderRadius:8,padding:12,textAlign:"center"}}>
                <div style={{fontSize:11,opacity:0.65,marginBottom:4}}>{lbl}</div>
                <div style={{fontSize:18,fontWeight:700}}>{val}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Admin summary stat cards ── */}
      {isAdmin && (
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:24}}>
          <StatCard label="🛡️ Welfare Paid"    value={wC.length+"/"+active.length}  sub={fmtKES(wTotal)+" collected"}                              color="#1b5a7a"/>
          <StatCard label="📈 Investment Paid" value={iC.length+"/"+active.length}  sub={fmtKES(iTotal)+" collected"}                              color="#2d7a1b"/>
          <StatCard label="Both Paid (Full)"   value={active.filter(u=>{const r=rowFor(u);return r.full;}).length+"/"+active.length} sub="Fully compliant members" color="#2d7a1b"/>
          <StatCard label="Shortfall"          value={fmtKES(Math.max(0,expected-collected))} sub={"of "+fmtKES(expected)+" expected"} color={collected>=expected?"#2d7a1b":"#c0392b"}/>
        </div>
      )}

      {/* ── Aggregated table ── */}
      <h3 style={S.secTitle}>
        {isAdmin ? "All Members — "+MONTHS[month]+" "+year : "My Contributions — "+MONTHS[month]+" "+year}
      </h3>

      <div style={{...S.card,padding:0,overflow:"hidden"}}>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead>
            <tr style={{background:"#f4f8f0",borderBottom:"2px solid #d8e8d0"}}>
              {isAdmin && <th style={{...S.th,paddingLeft:20}}>#</th>}
              {isAdmin && <th style={S.th}>Member</th>}
              {isAdmin && <th style={S.th}>Phone</th>}
              <th style={S.th}>🛡️ Welfare (KES {W.toLocaleString()})</th>
              <th style={S.th}>Welfare Ref</th>
              <th style={S.th}>📈 Investment (KES {IV.toLocaleString()})</th>
              <th style={S.th}>Investment Ref</th>
              <th style={{...S.th,textAlign:"right",paddingRight:20}}>Total Paid</th>
              <th style={S.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {(isAdmin ? allMembers : [currentUser]).map((u, idx) => {
              const {w, inv, total, full, partial} = rowFor(u);
              const rowBg = full ? "#fafffa" : partial ? "#fffdf0" : idx%2===0 ? "#fff" : "#fdfdf9";
              return (
                <tr key={u.id} style={{borderBottom:"1px solid #edf2e8",background:rowBg}}>
                  {isAdmin && (
                    <td style={{...S.td,paddingLeft:20,color:"#9aaa8a",fontSize:12,width:32}}>{idx+1}</td>
                  )}
                  {isAdmin && (
                    <td style={S.td}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <Av name={u.name}/>
                        <div>
                          <div style={{fontWeight:600,fontSize:13,color:"#1a2e0e"}}>{u.name}</div>
                          <div style={{fontSize:11,color:"#9aaa8a"}}>{u.status}</div>
                        </div>
                      </div>
                    </td>
                  )}
                  {isAdmin && (
                    <td style={S.td}>
                      <span style={{fontSize:12,color:"#6b7a5e",fontFamily:"'DM Mono'"}}>{u.phone}</span>
                    </td>
                  )}
                  {/* Welfare amount */}
                  <td style={S.td}>
                    {w
                      ? <span style={{fontFamily:"'DM Mono'",fontWeight:700,color:"#1b5a7a"}}>{fmtKES(w.amount)}</span>
                      : <span style={{color:"#bbb",fontSize:12}}>—</span>
                    }
                  </td>
                  {/* Welfare ref */}
                  <td style={S.td}>
                    <span style={{fontFamily:"'DM Mono'",fontSize:11,color:"#6b7a5e"}}>{w?.mpesaRef||"—"}</span>
                  </td>
                  {/* Investment amount */}
                  <td style={S.td}>
                    {inv
                      ? <span style={{fontFamily:"'DM Mono'",fontWeight:700,color:"#2d7a1b"}}>{fmtKES(inv.amount)}</span>
                      : <span style={{color:"#bbb",fontSize:12}}>—</span>
                    }
                  </td>
                  {/* Investment ref */}
                  <td style={S.td}>
                    <span style={{fontFamily:"'DM Mono'",fontSize:11,color:"#6b7a5e"}}>{inv?.mpesaRef||"—"}</span>
                  </td>
                  {/* Total */}
                  <td style={{...S.td,textAlign:"right",paddingRight:20}}>
                    <span style={{fontFamily:"'DM Mono'",fontWeight:800,fontSize:14,color: full?"#2d7a1b": total>0?"#7a6a1b":"#ccc"}}>
                      {total > 0 ? fmtKES(total) : "—"}
                    </span>
                  </td>
                  {/* Status badge */}
                  <td style={S.td}>
                    {full
                      ? <span style={{...S.badge,background:"#e8f5e0",color:"#2d7a1b"}}>✓ Full</span>
                      : partial
                        ? <span style={{...S.badge,background:"#fff3cd",color:"#7a5a1b"}}>⚡ Partial</span>
                        : <span style={{...S.badge,background:"#fde8e8",color:"#c0392b"}}>✗ None</span>
                    }
                  </td>
                </tr>
              );
            })}
          </tbody>
          {/* ── Footer totals row (admin only) ── */}
          {isAdmin && (
            <tfoot>
              <tr style={{borderTop:"2px solid #d8e8d0",background:"#f0f8e8"}}>
                <td colSpan={3} style={{...S.td,paddingLeft:20,fontWeight:700,color:"#1a2e0e",fontSize:13}}>
                  TOTALS — {MONTHS[month]} {year}
                </td>
                <td style={S.td}>
                  <span style={{fontFamily:"'DM Mono'",fontWeight:800,color:"#1b5a7a"}}>{fmtKES(wTotal)}</span>
                  <span style={{fontSize:11,color:"#6b7a5e",display:"block"}}>{wC.length} payments</span>
                </td>
                <td style={S.td}/>
                <td style={S.td}>
                  <span style={{fontFamily:"'DM Mono'",fontWeight:800,color:"#2d7a1b"}}>{fmtKES(iTotal)}</span>
                  <span style={{fontSize:11,color:"#6b7a5e",display:"block"}}>{iC.length} payments</span>
                </td>
                <td style={S.td}/>
                <td style={{...S.td,textAlign:"right",paddingRight:20}}>
                  <span style={{fontFamily:"'DM Mono'",fontWeight:800,fontSize:16,color:"#1a2e0e"}}>{fmtKES(collected)}</span>
                  <span style={{fontSize:11,color:"#6b7a5e",display:"block"}}>{rate}% collection</span>
                </td>
                <td style={S.td}/>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* ── Member own M-Pesa refs detail ── */}
      {!isAdmin && (myRow.w || myRow.inv) && (
        <div style={{...S.card,background:"#f4faf0",marginTop:4}}>
          <div style={{fontWeight:600,color:"#1a2e0e",marginBottom:12,fontSize:14}}>Payment Details — {MONTHS[month]} {year}</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            {[["🛡️ Welfare", myRow.w, CONTRIBUTION_TYPES.welfare], ["📈 Investment", myRow.inv, CONTRIBUTION_TYPES.investment]].map(([lbl, c, ct])=>(
              <div key={lbl} style={{background:"#fff",borderRadius:10,padding:14,border:"1px solid #ddeedd"}}>
                <div style={{fontWeight:700,color:ct.color,fontSize:13,marginBottom:8}}>{lbl}</div>
                {c ? (
                  <>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                      <span style={{fontSize:12,color:"#6b7a5e"}}>Amount</span>
                      <span style={{fontFamily:"'DM Mono'",fontWeight:700,color:ct.color}}>{fmtKES(c.amount)}</span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                      <span style={{fontSize:12,color:"#6b7a5e"}}>M-Pesa Ref</span>
                      <span style={{fontFamily:"'DM Mono'",fontSize:12,color:"#555"}}>{c.mpesaRef}</span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between"}}>
                      <span style={{fontSize:12,color:"#6b7a5e"}}>Date</span>
                      <span style={{fontSize:12,color:"#555"}}>{c.date}</span>
                    </div>
                  </>
                ) : (
                  <div style={{color:"#c0392b",fontSize:13,fontWeight:600}}>Not paid this month</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── WELFARE PAGE ─────────────────────────────────────────────────────────────
function WelfarePage({currentUser,users,loans,events,saveLoans,saveEvents,showToast,isAdmin}) {
  const [tab,setTab]=useState("events");

  const firstMember = users.find(u=>u.role==="member"&&u.status==="active")?.id || currentUser.id;

  // Admin: record a loan directly (approved immediately)
  const blankAdminLoan = {userId:firstMember, amount:"", purpose:"", notes:"", date:today()};
  const [showAdminLoanForm, setShowAdminLoanForm] = useState(false);
  const [adminLoanForm, setAdminLoanForm] = useState(blankAdminLoan);

  // Member: request a loan
  const blankRequest = {amount:"", purpose:"", notes:""};
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [requestForm, setRequestForm] = useState(blankRequest);

  // Event form (admin only)
  const blankEvent = {userId:firstMember, type:"hospitalization", description:"", date:today(), amount:""};
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventForm, setEventForm] = useState(blankEvent);

  const getName  = id => users.find(u=>u.id===id)?.name||"Unknown";
  const myLoans  = isAdmin ? loans : loans.filter(l=>l.userId===currentUser.id);
  const myEvents = isAdmin ? events : events.filter(e=>e.userId===currentUser.id);

  const pendingLoans = loans.filter(l=>l.status==="pending");

  // Admin records an already-approved loan
  const adminAddLoan = async () => {
    if (!adminLoanForm.amount||!adminLoanForm.purpose) return showToast("Please fill all required fields","error");
    const loan = {id:uid(),userId:adminLoanForm.userId,amount:Number(adminLoanForm.amount),date:adminLoanForm.date,repaidAmount:0,purpose:adminLoanForm.purpose,notes:adminLoanForm.notes,status:"active",requestDate:adminLoanForm.date};
    await saveLoans([...loans,loan]);
    showToast("Loan recorded successfully");
    setShowAdminLoanForm(false); setAdminLoanForm(blankAdminLoan);
  };

  // Member submits a loan request
  const submitRequest = async () => {
    if (!requestForm.amount||!requestForm.purpose) return showToast("Please fill amount and purpose","error");
    if (Number(requestForm.amount) <= 0) return showToast("Please enter a valid amount","error");
    const existing = loans.find(l=>l.userId===currentUser.id&&l.status==="pending");
    if (existing) return showToast("You already have a pending loan request","error");
    const loan = {id:uid(),userId:currentUser.id,amount:Number(requestForm.amount),date:"",repaidAmount:0,purpose:requestForm.purpose,notes:requestForm.notes,status:"pending",requestDate:today()};
    await saveLoans([...loans,loan]);
    showToast("Loan request submitted! Awaiting admin approval.");
    setShowRequestForm(false); setRequestForm(blankRequest);
  };

  // Admin approves a loan
  const approveLoan = async (loan) => {
    await saveLoans(loans.map(l=>l.id===loan.id?{...l,status:"active",date:today()}:l));
    showToast(getName(loan.userId)+"'s loan approved & disbursed");
  };

  // Admin rejects a loan
  const rejectLoan = async (loan) => {
    await saveLoans(loans.map(l=>l.id===loan.id?{...l,status:"rejected"}:l));
    showToast(getName(loan.userId)+"'s loan request rejected");
  };

  // Admin event
  const addEvent = async () => {
    if (!eventForm.description) return showToast("Please enter an event description","error");
    await saveEvents([...events,{id:uid(),userId:eventForm.userId,type:eventForm.type,description:eventForm.description,date:eventForm.date,amount:Number(eventForm.amount)||0}]);
    showToast("Welfare event recorded");
    setShowEventForm(false); setEventForm(blankEvent);
  };

  const EColors = {hospitalization:"#e8f0ff",bereavement:"#fde8e8",birth:"#e8f5e0",wedding:"#fff8e1",graduation:"#f0e8ff",other:"#f4f4f4"};
  const EIcons  = {hospitalization:"🏥",bereavement:"🕊️",birth:"👶",wedding:"💍",graduation:"🎓",other:"📋"};
  const ELabels = {hospitalization:"Hospitalization",bereavement:"Bereavement",birth:"New Baby",wedding:"Wedding",graduation:"Graduation",other:"Other"};

  const loanStatusStyle = s => {
    if (s==="active")   return {background:"#fff3cd",color:"#7a5a1b"};
    if (s==="repaid")   return {background:"#e8f5e0",color:"#2d7a1b"};
    if (s==="pending")  return {background:"#e8f0ff",color:"#1b5a7a"};
    if (s==="rejected") return {background:"#fde8e8",color:"#c0392b"};
    return {background:"#f0f0f0",color:"#555"};
  };

  return (
    <div style={S.page}>
      <Header title="Welfare & Benefits" sub="Loans, welfare events, and member support"/>

      <div style={{display:"flex",gap:0,marginBottom:24,borderBottom:"2px solid #e8f0e0"}}>
        {[["events","🤝 Welfare Events"],["loans","💰 Loans"]].map(([t,lbl])=>{
          const count = t==="loans"&&isAdmin&&pendingLoans.length>0 ? pendingLoans.length : 0;
          return (
            <button key={t} onClick={()=>setTab(t)}
              style={{padding:"10px 24px",border:"none",background:"none",fontSize:14,fontWeight:600,color:tab===t?"#2d7a1b":"#6b7a5e",borderBottom:tab===t?"2px solid #2d7a1b":"2px solid transparent",marginBottom:-2,cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
              {lbl}
              {count>0&&<span style={{background:"#c0392b",color:"#fff",borderRadius:20,fontSize:10,fontWeight:700,padding:"1px 7px"}}>{count}</span>}
            </button>
          );
        })}
      </div>

      {/* ── WELFARE EVENTS TAB ─────────────────────────────────────────────── */}
      {tab==="events" && (
        <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{fontSize:14,color:"#6b7a5e"}}>{myEvents.length} welfare event{myEvents.length!==1?"s":""} recorded</div>
            {isAdmin && (
              <button style={{...S.btnPrimary,width:"auto",marginTop:0,padding:"10px 20px",display:"inline-flex",alignItems:"center",gap:8}}
                onClick={()=>setShowEventForm(p=>!p)}>
                <Icon name="plus" size={15}/>{showEventForm?"Cancel":"Record New Event"}
              </button>
            )}
          </div>

          {isAdmin && showEventForm && (
            <div style={{...S.card,background:"#f4faf0",border:"2px solid #b8e0a8",marginBottom:20}}>
              <h4 style={{fontSize:16,fontWeight:700,color:"#1a2e0e",marginBottom:18}}>🤝 Record Welfare Event</h4>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                <div>
                  <label style={S.label}>Member</label>
                  <select style={S.input} value={eventForm.userId} onChange={e=>setEventForm(p=>({...p,userId:e.target.value}))}>
                    {users.filter(u=>u.role==="member").map(u=>(
                      <option key={u.id} value={u.id}>{u.name}{u.status!=="active"?" ("+u.status+")":""}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={S.label}>Event Type</label>
                  <select style={S.input} value={eventForm.type} onChange={e=>setEventForm(p=>({...p,type:e.target.value}))}>
                    {Object.entries(ELabels).map(([k,v])=><option key={k} value={k}>{EIcons[k]} {v}</option>)}
                  </select>
                </div>
                <div style={{gridColumn:"1/-1"}}>
                  <label style={S.label}>Description / Details</label>
                  <input style={S.input} placeholder="Describe the event…" value={eventForm.description} onChange={e=>setEventForm(p=>({...p,description:e.target.value}))}/>
                </div>
                <div>
                  <label style={S.label}>Date of Event</label>
                  <input style={S.input} type="date" value={eventForm.date} onChange={e=>setEventForm(p=>({...p,date:e.target.value}))}/>
                </div>
                <div>
                  <label style={S.label}>Amount Disbursed (KES) — optional</label>
                  <input style={S.input} type="number" placeholder="0" value={eventForm.amount} onChange={e=>setEventForm(p=>({...p,amount:e.target.value}))}/>
                </div>
              </div>
              <div style={{display:"flex",gap:10,marginTop:16}}>
                <button style={{...S.btnPrimary,width:"auto",marginTop:0,padding:"10px 28px"}} onClick={addEvent}>Save Event</button>
                <button style={{...S.btnSm,background:"#eee",color:"#555",padding:"10px 20px"}} onClick={()=>setShowEventForm(false)}>Cancel</button>
              </div>
            </div>
          )}

          {myEvents.length===0 && (
            <div style={{textAlign:"center",padding:48,color:"#6b7a5e"}}>
              <div style={{fontSize:40,marginBottom:10}}>🤝</div>
              <div style={{fontWeight:600}}>No welfare events recorded yet</div>
              {isAdmin&&<div style={{fontSize:13,color:"#9aaa8a",marginTop:6}}>Click "Record New Event" above to add one</div>}
            </div>
          )}
          {myEvents.map(e=>(
            <div key={e.id} style={{...S.card,background:EColors[e.type]||"#f8f8f8",display:"flex",gap:14,alignItems:"flex-start",marginBottom:10}}>
              <div style={{fontSize:32,flexShrink:0}}>{EIcons[e.type]||"📋"}</div>
              <div style={{flex:1}}>
                {isAdmin&&<div style={{fontWeight:700,fontSize:14,color:"#1a2e0e",marginBottom:2}}>{getName(e.userId)}</div>}
                <div style={{fontSize:14,color:"#1a2e0e"}}>{e.description}</div>
                <div style={{display:"flex",gap:8,marginTop:6,alignItems:"center",flexWrap:"wrap"}}>
                  <span style={{...S.badge,background:"rgba(0,0,0,0.06)",color:"#444"}}>{ELabels[e.type]||e.type}</span>
                  <span style={{fontSize:12,color:"#6b7a5e"}}>📅 {e.date}</span>
                </div>
              </div>
              {e.amount>0&&(
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontSize:11,color:"#6b7a5e",marginBottom:2}}>Disbursed</div>
                  <div style={{fontFamily:"'DM Mono'",fontWeight:700,fontSize:16,color:"#2d7a1b"}}>{fmtKES(e.amount)}</div>
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {/* ── LOANS TAB ──────────────────────────────────────────────────────── */}
      {tab==="loans" && (
        <>
          {/* ── ADMIN: pending requests banner ── */}
          {isAdmin && pendingLoans.length>0 && (
            <div style={{...S.card,background:"#fff8e1",border:"2px solid #f39c12",marginBottom:20}}>
              <div style={{fontWeight:700,color:"#7a5a1b",fontSize:15,marginBottom:12}}>
                ⏳ {pendingLoans.length} Pending Loan Request{pendingLoans.length!==1?"s":""} — Awaiting Decision
              </div>
              {pendingLoans.map(l=>(
                <div key={l.id} style={{background:"#fff",borderRadius:10,padding:14,marginBottom:10,display:"flex",alignItems:"center",gap:14,border:"1px solid #ffe08a"}}>
                  <Av name={getName(l.userId)}/>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:14,color:"#1a2e0e"}}>{getName(l.userId)}</div>
                    <div style={{fontSize:13,color:"#6b7a5e"}}>Purpose: <strong>{l.purpose}</strong> · Requested: {l.requestDate}</div>
                    {l.notes&&<div style={{fontSize:12,color:"#888",marginTop:3,fontStyle:"italic"}}>"{l.notes}"</div>}
                  </div>
                  <div style={{textAlign:"right",marginRight:12}}>
                    <div style={{fontFamily:"'DM Mono'",fontWeight:800,fontSize:20,color:"#1a2e0e"}}>{fmtKES(l.amount)}</div>
                    <div style={{fontSize:11,color:"#6b7a5e"}}>requested</div>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:8}}>
                    <button onClick={()=>approveLoan(l)}
                      style={{padding:"8px 18px",background:"#2d7a1b",color:"#fff",border:"none",borderRadius:7,fontSize:13,fontWeight:700,cursor:"pointer"}}>
                      ✓ Approve
                    </button>
                    <button onClick={()=>rejectLoan(l)}
                      style={{padding:"8px 18px",background:"#fde8e8",color:"#c0392b",border:"1px solid #f0b8b8",borderRadius:7,fontSize:13,fontWeight:700,cursor:"pointer"}}>
                      ✗ Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── MEMBER: request a loan CTA ── */}
          {!isAdmin && (
            <>
              {/* Show CTA only if no pending request */}
              {!loans.find(l=>l.userId===currentUser.id&&l.status==="pending") ? (
                <div style={{...S.card,background:"linear-gradient(135deg,#f4faf0,#e8f5e0)",border:"2px solid #b8e0a8",marginBottom:20,display:"flex",alignItems:"center",gap:16}}>
                  <div style={{fontSize:36}}>💰</div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:16,color:"#1a2e0e"}}>Need a Group Loan?</div>
                    <div style={{fontSize:13,color:"#3a5a2e",marginTop:3}}>Submit a request and the group administrators will review it at the next meeting.</div>
                  </div>
                  <button
                    style={{...S.btnPrimary,width:"auto",marginTop:0,padding:"12px 24px",whiteSpace:"nowrap"}}
                    onClick={()=>setShowRequestForm(p=>!p)}>
                    {showRequestForm?"Cancel":"Request a Loan"}
                  </button>
                </div>
              ) : (
                <div style={{...S.card,background:"#e8f0ff",border:"2px solid #6090cc",marginBottom:20,display:"flex",alignItems:"center",gap:14}}>
                  <div style={{fontSize:28}}>⏳</div>
                  <div>
                    <div style={{fontWeight:700,color:"#1b3a7a"}}>Loan request pending</div>
                    <div style={{fontSize:13,color:"#3a5a8e",marginTop:2}}>Your request is awaiting admin review. You'll be notified once a decision is made.</div>
                  </div>
                </div>
              )}

              {/* Request form */}
              {showRequestForm && (
                <div style={{...S.card,background:"#f4faf0",border:"2px solid #b8e0a8",marginBottom:20}}>
                  <h4 style={{fontSize:16,fontWeight:700,color:"#1a2e0e",marginBottom:6}}>💰 Loan Request</h4>
                  <p style={{fontSize:13,color:"#6b7a5e",marginBottom:16}}>Fill in the details below. Your request will be reviewed by administrators.</p>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                    <div>
                      <label style={S.label}>Amount Requested (KES) <span style={{color:"#c0392b"}}>*</span></label>
                      <input style={S.input} type="number" placeholder="e.g. 50000"
                        value={requestForm.amount} onChange={e=>setRequestForm(p=>({...p,amount:e.target.value}))}/>
                    </div>
                    <div>
                      <label style={S.label}>Purpose / Category <span style={{color:"#c0392b"}}>*</span></label>
                      <select style={S.input} value={requestForm.purpose} onChange={e=>setRequestForm(p=>({...p,purpose:e.target.value}))}>
                        <option value="">Select purpose…</option>
                        {["Medical","Education","Business","Emergency","Home Improvement","Other"].map(p=>(
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div style={{gridColumn:"1/-1"}}>
                      <label style={S.label}>Additional Notes / Justification</label>
                      <input style={S.input} placeholder="Briefly explain why you need this loan…"
                        value={requestForm.notes} onChange={e=>setRequestForm(p=>({...p,notes:e.target.value}))}/>
                    </div>
                  </div>
                  <div style={{background:"#fff8e1",borderRadius:8,padding:"10px 14px",marginTop:12,fontSize:12,color:"#7a5a1b"}}>
                    ℹ️ Loan eligibility and amount may be subject to group rules, your contribution history, and administrator discretion.
                  </div>
                  <div style={{display:"flex",gap:10,marginTop:16}}>
                    <button style={{...S.btnPrimary,width:"auto",marginTop:0,padding:"10px 28px"}} onClick={submitRequest}>Submit Request</button>
                    <button style={{...S.btnSm,background:"#eee",color:"#555",padding:"10px 20px"}} onClick={()=>setShowRequestForm(false)}>Cancel</button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── ADMIN: record loan directly ── */}
          {isAdmin && (
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <div style={{fontSize:14,color:"#6b7a5e"}}>{myLoans.length} loan record{myLoans.length!==1?"s":""}</div>
              <button style={{...S.btnPrimary,width:"auto",marginTop:0,padding:"10px 20px",display:"inline-flex",alignItems:"center",gap:8}}
                onClick={()=>setShowAdminLoanForm(p=>!p)}>
                <Icon name="plus" size={15}/>{showAdminLoanForm?"Cancel":"Record Loan Directly"}
              </button>
            </div>
          )}

          {isAdmin && showAdminLoanForm && (
            <div style={{...S.card,background:"#f4faf0",border:"2px solid #b8e0a8",marginBottom:20}}>
              <h4 style={{fontSize:16,fontWeight:700,color:"#1a2e0e",marginBottom:18}}>💰 Record Disbursed Loan</h4>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                <div>
                  <label style={S.label}>Member</label>
                  <select style={S.input} value={adminLoanForm.userId} onChange={e=>setAdminLoanForm(p=>({...p,userId:e.target.value}))}>
                    {users.filter(u=>u.role==="member").map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={S.label}>Amount (KES)</label>
                  <input style={S.input} type="number" placeholder="e.g. 50000" value={adminLoanForm.amount} onChange={e=>setAdminLoanForm(p=>({...p,amount:e.target.value}))}/>
                </div>
                <div>
                  <label style={S.label}>Purpose</label>
                  <input style={S.input} placeholder="e.g. Medical, School fees…" value={adminLoanForm.purpose} onChange={e=>setAdminLoanForm(p=>({...p,purpose:e.target.value}))}/>
                </div>
                <div>
                  <label style={S.label}>Date Disbursed</label>
                  <input style={S.input} type="date" value={adminLoanForm.date} onChange={e=>setAdminLoanForm(p=>({...p,date:e.target.value}))}/>
                </div>
                <div style={{gridColumn:"1/-1"}}>
                  <label style={S.label}>Notes</label>
                  <input style={S.input} placeholder="Any additional notes…" value={adminLoanForm.notes} onChange={e=>setAdminLoanForm(p=>({...p,notes:e.target.value}))}/>
                </div>
              </div>
              <div style={{display:"flex",gap:10,marginTop:16}}>
                <button style={{...S.btnPrimary,width:"auto",marginTop:0,padding:"10px 28px"}} onClick={adminAddLoan}>Save Loan</button>
                <button style={{...S.btnSm,background:"#eee",color:"#555",padding:"10px 20px"}} onClick={()=>setShowAdminLoanForm(false)}>Cancel</button>
              </div>
            </div>
          )}

          {/* ── Loan list ── */}
          {myLoans.length===0 && (
            <div style={{textAlign:"center",padding:48,color:"#6b7a5e"}}>
              <div style={{fontSize:40,marginBottom:10}}>💰</div>
              <div style={{fontWeight:600}}>No loan records yet</div>
              {!isAdmin&&<div style={{fontSize:13,color:"#9aaa8a",marginTop:6}}>Use "Request a Loan" above to submit a request</div>}
            </div>
          )}

          {myLoans.map(l=>{
            const ss = loanStatusStyle(l.status);
            const isPending  = l.status==="pending";
            const isActive   = l.status==="active";
            const isRepaid   = l.status==="repaid";
            const isRejected = l.status==="rejected";
            const pct = isActive||isRepaid ? Math.min(100,Math.round((l.repaidAmount/l.amount)*100)) : 0;
            return (
              <div key={l.id} style={{...S.card,marginBottom:12,border:"1px solid #e8f0e0"}}>
                <div style={{display:"flex",alignItems:"flex-start",gap:14}}>
                  <div style={{fontSize:28,flexShrink:0}}>{isPending?"⏳":isRejected?"❌":isRepaid?"✅":"💰"}</div>
                  <div style={{flex:1}}>
                    {isAdmin&&<div style={{fontWeight:700,fontSize:14,marginBottom:4}}>{getName(l.userId)}</div>}
                    <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:6}}>
                      <strong style={{fontSize:14,color:"#1a2e0e"}}>{l.purpose}</strong>
                      <span style={{...S.badge,...ss}}>{l.status}</span>
                    </div>
                    <div style={{fontSize:12,color:"#6b7a5e"}}>
                      Requested: {l.requestDate||"—"}
                      {l.date&&<span> &nbsp;·&nbsp; Disbursed: {l.date}</span>}
                    </div>
                    {l.notes&&<div style={{fontSize:12,color:"#888",marginTop:4,fontStyle:"italic"}}>"{l.notes}"</div>}
                    {(isActive||isRepaid)&&(
                      <div style={{marginTop:10}}>
                        <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#6b7a5e",marginBottom:4}}>
                          <span>Repayment progress</span>
                          <span>{pct}%</span>
                        </div>
                        <div style={{background:"#e8f0e0",borderRadius:4,height:8,width:"100%"}}>
                          <div style={{background:isRepaid?"#2d7a1b":"#7ab81b",borderRadius:4,height:"100%",width:pct+"%",transition:"width .4s"}}/>
                        </div>
                        <div style={{fontSize:12,color:"#6b7a5e",marginTop:4}}>Repaid: {fmtKES(l.repaidAmount)} of {fmtKES(l.amount)}</div>
                      </div>
                    )}
                    {isPending&&!isAdmin&&(
                      <div style={{marginTop:8,fontSize:12,color:"#1b5a7a",background:"#e8f0ff",borderRadius:6,padding:"6px 10px",display:"inline-block"}}>
                        Your request is under review by administrators
                      </div>
                    )}
                    {isRejected&&(
                      <div style={{marginTop:8,fontSize:12,color:"#c0392b",background:"#fde8e8",borderRadius:6,padding:"6px 10px",display:"inline-block"}}>
                        This request was not approved
                      </div>
                    )}
                  </div>
                  <div style={{textAlign:"right",flexShrink:0}}>
                    <div style={{fontFamily:"'DM Mono'",fontWeight:800,fontSize:20,color:"#1a2e0e"}}>{fmtKES(l.amount)}</div>
                    {isActive&&<div style={{fontSize:11,color:"#6b7a5e",marginTop:2}}>{fmtKES(l.amount-l.repaidAmount)} outstanding</div>}
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

// ─── M-PESA SIMULATOR ────────────────────────────────────────────────────────
function MpesaSimPage({users,contributions,saveContributions,showToast}) {
  const [phone,       setPhone]      =useState("");
  const [contribType, setContribType]=useState("welfare");
  const [month,       setMonth]      =useState(CURRENT_MONTH);
  const [year,        setYear]       =useState(CURRENT_YEAR);
  const [processing,  setProcessing] =useState(false);
  const [log,         setLog]        =useState([]);

  const ct = CONTRIBUTION_TYPES[contribType];

  const simulate = async () => {
    const user = users.find(u=>u.phone===phone);
    if (!user) return showToast("No member found with this phone number","error");
    if (user.status!=="active") return showToast("Member account is not active","error");
    const exists = contributions.find(c=>c.userId===user.id&&c.type===contribType&&c.month===month&&c.year===year);
    if (exists) return showToast(user.name+" already has a "+ct.label+" payment for "+MONTHS[month]+" "+year,"error");

    setProcessing(true);
    const ref = genRef();
    setLog(p=>[{ref,phone,userName:user.name,contribType,amount:ct.amount,account:ct.account,month,year,time:new Date().toLocaleTimeString()},...p]);
    await new Promise(r=>setTimeout(r,1800));

    await saveContributions([...contributions,{id:uid(),userId:user.id,type:contribType,amount:ct.amount,month:Number(month),year:Number(year),mpesaRef:ref,date:today(),status:"confirmed"}]);
    setProcessing(false);
    showToast("✓ "+ct.label+" payment confirmed for "+user.name+" — "+MONTHS[month]+" "+year+" ("+ref+")");
  };

  return (
    <div style={S.page}>
      <Header title="M-Pesa C2B Simulator" sub="Simulate Safaricom payment callbacks for testing"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}}>
        <div>
          <div style={{...S.card,background:"#1a3d0a",color:"#fff",marginBottom:16}}>
            <div style={{fontSize:10,opacity:0.5,letterSpacing:2,marginBottom:6}}>SAFARICOM M-PESA C2B</div>
            <div style={{fontSize:18,fontWeight:700,marginBottom:6}}>C2B Integration Config</div>
            <div style={{fontSize:11,opacity:0.7,lineHeight:1.7,marginBottom:12}}>In production, Safaricom sends HTTP callbacks to your registered endpoint on payment receipt. This simulator mimics that full flow.</div>
            <div style={{background:"rgba(255,255,255,0.07)",borderRadius:8,padding:10,fontSize:10,fontFamily:"'DM Mono'",lineHeight:2.1}}>
              {[["OAuth","POST /oauth/v1/generate?grant_type=client_credentials"],["Register URL","POST /mpesa/c2b/v1/registerurl"],["Validate","POST /api/mpesa/validate → ResultCode: 0"],["Confirm","POST /api/mpesa/confirm → save to DB"]].map(([k,v])=>(
                <div key={k}><span style={{opacity:0.5}}>{k}: </span><span style={{opacity:0.9}}>{v}</span></div>
              ))}
            </div>
            <div style={{marginTop:12,padding:"8px 10px",background:"rgba(255,255,255,0.05)",borderRadius:6,fontSize:10,fontFamily:"'DM Mono'"}}>
              <div style={{opacity:0.5,marginBottom:4}}>ACCOUNT MAPPING:</div>
              <div style={{opacity:0.8}}>01101727474001 → welfare</div>
              <div style={{opacity:0.8}}>01101727474002 → investment</div>
            </div>
          </div>

          <div style={S.card}>
            <h3 style={{marginBottom:16,color:"#1a2e0e",fontSize:15,fontWeight:700}}>Simulate Incoming Payment</h3>

            <label style={S.label}>Member Phone</label>
            <select style={S.input} value={phone} onChange={e=>setPhone(e.target.value)}>
              <option value="">Select member…</option>
              {users.filter(u=>u.role==="member"&&u.status==="active").map(u=>(
                <option key={u.id} value={u.phone}>{u.name} ({u.phone})</option>
              ))}
            </select>

            <label style={S.label}>Contribution Type</label>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:4,marginBottom:8}}>
              {Object.entries(CONTRIBUTION_TYPES).map(([key,c])=>(
                <button key={key} onClick={()=>setContribType(key)}
                  style={{padding:"10px 12px",border:"2px solid "+(contribType===key?c.color:"#e8f0e0"),borderRadius:8,background:contribType===key?c.bg:"#fff",color:c.color,fontWeight:600,fontSize:13,display:"flex",alignItems:"center",gap:6,justifyContent:"center",cursor:"pointer"}}>
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>

            <div style={{background:"#f0f8e8",borderRadius:8,padding:"8px 12px",marginBottom:4,fontSize:12,color:"#3a5a2e"}}>
              <span style={{color:"#6b7a5e"}}>Paybill: </span><strong>400200</strong>
              <span style={{color:"#6b7a5e",marginLeft:12}}>Account: </span>
              <strong style={{fontFamily:"'DM Mono'"}}>{ct.account}</strong>
              <span style={{color:"#6b7a5e",marginLeft:12}}>Amount: </span>
              <strong>KES {ct.amount.toLocaleString()}</strong>
            </div>

            <label style={S.label}>For Month / Year</label>
            <div style={{display:"flex",gap:8}}>
              <select style={{...S.input,flex:1}} value={month} onChange={e=>setMonth(Number(e.target.value))}>
                {MONTHS.map((m,i)=><option key={i} value={i}>{m}</option>)}
              </select>
              <select style={{...S.input,width:90}} value={year} onChange={e=>setYear(Number(e.target.value))}>
                {[2024,2025,2026].map(y=><option key={y}>{y}</option>)}
              </select>
            </div>

            <button
              style={{...S.btnPrimary,opacity:processing?0.7:1,display:"flex",alignItems:"center",gap:8,justifyContent:"center"}}
              onClick={simulate} disabled={processing}>
              {processing
                ? <><span style={{width:14,height:14,border:"2px solid #fff",borderTopColor:"transparent",borderRadius:"50%",display:"inline-block",animation:"spin 0.8s linear infinite"}}/> Processing…</>
                : "▶ Send "+ct.label+" Payment Callback"}
            </button>
          </div>
        </div>

        <div style={S.card}>
          <h3 style={{marginBottom:12,color:"#1a2e0e",fontSize:15,fontWeight:700}}>Callback Log</h3>
          {log.length===0 && (
            <div style={{color:"#6b7a5e",fontSize:13,textAlign:"center",padding:32}}>
              No callbacks yet. Simulate a payment on the left.
            </div>
          )}
          {log.map((l,i)=>(
            <div key={i} style={{background:"#0d1f07",borderRadius:8,padding:12,marginBottom:8,fontFamily:"'DM Mono'",fontSize:11,lineHeight:1.9}}>
              <div style={{color:"#7aff4a"}}>✓ C2B_CONFIRMATION [{l.time}]</div>
              <div style={{color:"#8aaa7a"}}>TransID: {l.ref}</div>
              <div style={{color:"#8aaa7a"}}>MSISDN: {l.phone}</div>
              <div style={{color:"#8aaa7a"}}>Name: {l.userName}</div>
              <div style={{color:"#8aaa7a"}}>TransAmount: {l.amount}</div>
              <div style={{color:"#8aaa7a"}}>BillRefNumber: {l.account}</div>
              <div style={{color:"#8aaa7a"}}>Period: {MONTHS[l.month]} {l.year}</div>
              <div style={{color:"#ffe066"}}>→ Account matched: {l.contribType.toUpperCase()}</div>
              <div style={{color:"#4aafff"}}>→ Contribution saved to database ✓</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────
function Header({title,sub}) {
  return (
    <div style={{marginBottom:24}}>
      <h1 style={{fontSize:24,fontWeight:800,color:"#1a2e0e",letterSpacing:-0.5}}>{title}</h1>
      {sub&&<p style={{fontSize:14,color:"#6b7a5e",marginTop:2}}>{sub}</p>}
    </div>
  );
}
function StatCard({label,value,sub,color}) {
  return (
    <div style={{background:"#fff",borderRadius:12,padding:20,border:"1px solid #e8f0e0",boxShadow:"0 1px 4px rgba(0,0,0,0.04)"}}>
      <div style={{fontSize:11,color:"#6b7a5e",textTransform:"uppercase",letterSpacing:1,marginBottom:8}}>{label}</div>
      <div style={{fontSize:26,fontWeight:800,color,letterSpacing:-1}}>{value}</div>
      <div style={{fontSize:12,color:"#9aaa8a",marginTop:4}}>{sub}</div>
    </div>
  );
}
function Bage({ok,label}) {
  return <span style={{...S.badge,background:ok?"#e8f5e0":"#fde8e8",color:ok?"#2d7a1b":"#c0392b"}}>{label}</span>;
}
function Av({name}) {
  return <div style={{width:34,height:34,borderRadius:"50%",background:"#2d7a1b",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:14,flexShrink:0}}>{(name||"?")[0]}</div>;
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const S = {
  app:       {fontFamily:"'Outfit',sans-serif",minHeight:"100vh",background:"#f4f8f0"},
  splash:    {display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100vh",background:"#1a3d0a"},
  splashLogo:{fontSize:56,fontWeight:900,color:"#7aff4a",letterSpacing:-2,fontFamily:"'Outfit'"},
  authPage:  {minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(135deg,#0d2006,#1e4a0a,#0d2006)",padding:20},
  authCard:  {background:"#fff",borderRadius:16,padding:36,width:"100%",maxWidth:400,boxShadow:"0 20px 60px rgba(0,0,0,0.3)"},
  authLogo:  {fontSize:40,fontWeight:900,color:"#2d7a1b",letterSpacing:-1,textAlign:"center",marginBottom:4},
  authSub:   {textAlign:"center",fontSize:12,color:"#9aaa8a",marginBottom:20,letterSpacing:1},
  authTitle: {fontSize:22,fontWeight:800,color:"#1a2e0e",marginBottom:4},
  shell:     {display:"flex",minHeight:"100vh"},
  sidebar:   {width:220,background:"linear-gradient(180deg,#1a3d0a,#0d2006)",display:"flex",flexDirection:"column",padding:20,flexShrink:0},
  sidebarLogo:{marginBottom:32},
  logoText:  {display:"block",fontSize:32,fontWeight:900,color:"#7aff4a",letterSpacing:-1},
  logoSub:   {display:"block",fontSize:10,color:"#5a8a4a",letterSpacing:1,marginTop:-4},
  navItem:   {display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 12px",borderRadius:8,border:"none",background:"none",color:"#8aaa7a",fontSize:13,fontWeight:500,textAlign:"left",marginBottom:2},
  navActive: {background:"rgba(122,255,74,0.12)",color:"#7aff4a",fontWeight:600},
  sidebarUser:{display:"flex",alignItems:"center",gap:10,padding:"12px 8px",borderTop:"1px solid rgba(255,255,255,0.08)",marginTop:16},
  logoutBtn: {marginLeft:"auto",background:"none",border:"none",color:"#5a8a4a",padding:4,cursor:"pointer"},
  main:      {flex:1,padding:"28px 32px",overflowY:"auto"},
  page:      {maxWidth:980,margin:"0 auto"},
  card:      {background:"#fff",borderRadius:12,padding:20,boxShadow:"0 1px 4px rgba(0,0,0,0.05)",border:"1px solid #e8f0e0",marginBottom:16},
  statsGrid: {display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:24},
  secTitle:  {fontSize:15,fontWeight:700,color:"#1a2e0e",marginBottom:12,marginTop:4},
  label:     {display:"block",fontSize:12,fontWeight:600,color:"#3a5a2e",marginBottom:4,marginTop:12},
  input:     {display:"block",width:"100%",padding:"10px 12px",border:"1.5px solid #d8e8d0",borderRadius:8,fontSize:14,color:"#1a2e0e",background:"#fafdf8",outline:"none"},
  select:    {padding:"10px 12px",border:"1.5px solid #d8e8d0",borderRadius:8,fontSize:14,color:"#1a2e0e",background:"#fafdf8"},
  btnPrimary:{display:"block",width:"100%",padding:"12px 20px",background:"#2d7a1b",color:"#fff",border:"none",borderRadius:8,fontSize:14,fontWeight:700,marginTop:16,cursor:"pointer"},
  btnSm:     {padding:"6px 14px",border:"none",borderRadius:6,fontSize:12,fontWeight:600,cursor:"pointer"},
  link:      {color:"#2d7a1b",fontWeight:600,cursor:"pointer"},
  demoBox:   {marginTop:20,background:"#f0f8e8",borderRadius:8,padding:10,fontSize:11,color:"#3a5a2e",textAlign:"center"},
  alertBox:  {display:"flex",alignItems:"flex-start",gap:12,padding:16,borderRadius:10,border:"1.5px solid"},
  row:       {display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:"1px solid #f0f4ec"},
  badge:     {padding:"3px 10px",borderRadius:20,fontSize:11,fontWeight:600,whiteSpace:"nowrap",display:"inline-block"},
  th:        {textAlign:"left",padding:"8px 12px",fontSize:11,fontWeight:700,color:"#6b7a5e",textTransform:"uppercase",letterSpacing:0.5},
  td:        {padding:"10px 12px",fontSize:13,color:"#1a2e0e"},
  toast:     {position:"fixed",top:20,right:20,color:"#fff",padding:"12px 20px",borderRadius:10,fontSize:14,fontWeight:500,zIndex:9999,boxShadow:"0 4px 20px rgba(0,0,0,0.2)",fontFamily:"'Outfit'"},
};
