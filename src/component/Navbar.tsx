const Navbar = () =>{
    return(
        <div className="bg-red-500 h-[20%] flex justify-between py-4 px-12.5 ">
            <div className="flex text-4xl gap-4">
            <div>🆘</div>
            <div>
                <div className="text-white text-2xl font-medium">Emergency SOS Finder</div>
                <div className="text-gray-200 text-sm">Find nearby help instantly</div>
            </div>
            </div>
            <div className="bg-white border w-[6%] rounded-[100%] text-red-500 p-2 text-3xl font-medium">
                SOS
            </div>
        </div>
    )
}
export default Navbar;