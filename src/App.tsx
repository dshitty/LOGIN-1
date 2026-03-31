
import { Route, Routes } from "react-router-dom";
import Test from "./pages/Login3";
import Dashboard1 from "./pages/Dashboard1";

import AuthDashboard1 from "./pages/AuthDashboard1";

const App = () => {
  return (
<div>
    
 
   
   <Routes>
    <Route path="/auth" element={<AuthDashboard1/>}/>
   <Route path="/dashboard" element={<Dashboard1/>}/>
   <Route path="/" element={<Test/>}/>
   </Routes>
  
</div>
  );
};
export default App;
