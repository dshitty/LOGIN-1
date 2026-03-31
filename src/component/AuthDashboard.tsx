import { useEffect, useState } from "react";

const AdminDashboard = () => {
    const [sosList, setSOSList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [sosData, setsosData] = useState(false)
    
    // Fetch all SOS records from backend
    useEffect(() => {
        const fetchSOS = async () => {
            try {
                const res = await fetch("http://localhost:3000/api/v1/admin"); // Step 1 backend
                const data = await res.json();
                setSOSList(data);
                setLoading(false);
            } catch (err) {
                console.error("Error fetching SOS:", err);
            }
        };
        
        fetchSOS();
    }, []);
    
    const totalAlerts = sosList.length;
    const pending = sosList.filter((s)=>s.status==="pending").length;
    const assigned = sosList.filter((s)=>s.status==="assigned").length;
    const resolved = sosList.filter((s)=>s.status==="resolved").length;
  
  useEffect(() => {
    setsosData(totalAlerts > 0);
  }, [totalAlerts]);


  if (loading) return <div className="p-4">Loading SOS data...</div>;

  const updateStatus = async (id:string, newStatus:string)=>{

    try{
      await fetch(`http://localhost:3000/api/v1/admin/${id}`,{
        method: "PUT",
        headers: {"Content-Type" : "application/json"},
        body:JSON.stringify({
            status: newStatus
        })
      })
      setSOSList((x)=>x.map((sos)=>sos._id==id?{...sos,status:newStatus}:sos))
    }
 catch(error)
 {
    console.log("failed updating status",error);
 }
  }

  return (
    <div className="p-6 bg-gray-100 w-screen h-screen flex justify-center">
        <div className="w-[95%] h-[80%] flex flex-col items-center gap-9">
        <div className="w-full h-[25%]   flex justify-between ">
            <div  className="flex border border-gray-300  w-[23%] rounded-2xl font-medium text-gray-800 p-9 cursor-pointer shadow-lg hover:shadow-xl flex-col  ">TOTAL ALERTS <div>{totalAlerts}</div></div>
            <div className="flex border-gray-300 w-[23%] rounded-2xl font-medium text-gray-800 p-9 cursor-pointer shadow-lg hover:shadow-xl flex-col ">PENDING <div>{pending}</div></div>
            <div className="flex border-gray-300 w-[23%] rounded-2xl font-medium text-gray-800 p-9 cursor-pointer shadow-lg hover:shadow-xl flex-col ">ASSIGNED <div>{assigned}</div></div>
            <div className="flex border-gray-300 w-[23%] rounded-2xl font-medium text-gray-800 p-9 cursor-pointer shadow-lg hover:shadow-xl flex-col ">RESOLVED <div>{resolved}</div></div>
        </div>
        <div className="w-full h-[60%] border border-gray-300 rounded-2xl shadow-lg    ">
            <div className="w-full h-[20%] border-b border-gray-300 text-black font-medium p-3 text-xl">
               🚨 Emergency Alerts
            </div>
            
            <div className="text-gray-500 flex flex-col h-[80%] justify-center items-center">
            {sosData ? (
  <div className="w-full h-full overflow-auto">
    {sosList.map((sos) => (
        <div className="">
      <div key={sos._id} className="border border-gray-300 bg-gray-200 border-b-0 h-[40%] p-2">
       <div> Emergency type : {sos.type}</div>
      <div>  User's location: ({sos.lattitude}, {sos.longitude})</div>
      <div >Status: {sos.status}</div>
      
      </div>
      <div  className=" bg-gray-200 h-[40%] p-2 ">
      <select className="border border-gray-300 h-9 bg-white rounded-xl" value={sos.status} onChange={(e)=> updateStatus(sos._id, e.target.value)}>
        <option value="pending">Pending</option>
        <option value="assigned">assign</option>
        <option value="resolved">Resolve</option>
      </select>
      </div>
   </div>

      
    
    ))}
  </div>
) : (
  <div className="text-center">
    <div >⏱</div>
    <div>No alerts found</div>
    <div>Alerts will appear here in real-time</div>
  </div>
)}


         
            </div>



        </div>

    </div>
  
    </div>
  );
};

export default AdminDashboard;