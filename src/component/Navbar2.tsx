const Navbar2 = () =>{
    const handleRestart = ()=>{
        window.location.reload();
    }
    return(
             <div className="bg-blue-950 w-full h-[15%] relative flex justify-between p-4">
                <div className="flex gap-2 ml-3">
                <div className="text-2xl"> 🚨 </div>
           
            <div className="flex flex-col  "> 
                <div className="text-2xl font-bold">Emergency CMS</div>
                <div className="text-gray-400 ml-0.5">Live Dashboard</div>
            </div>
            </div>
            <div onClick={handleRestart} className="text-2xl mr-9 mt-2 cursor-pointer">
                ⟳
            </div>

        </div>
    )
}
export default Navbar2