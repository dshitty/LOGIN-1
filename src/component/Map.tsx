import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Lottie from "lottie-react";
import loadingAnim from "../animations/loading.json";

// Fix default marker icons in Leaflet
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// --- Modified interface to include type ---
interface Place {
  id: number;
  lat: number;
  lng: number;
  name: string;
  type: "hospital" | "police" | "fire_station";
  distance: number;
}

const Map: React.FC = () => {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [nearestHospitalDistance, setNearestHospitalDistance] = useState<
    number | null
  >(null);
  const [loading, setLoading] = useState(false);

  // --- Get user location ---
  useEffect(() => {
    if (position) return; // Don't request again if already have position

    console.log("Requesting geolocation...");
    const timeout = setTimeout(() => {
      console.log(
        "Geolocation timeout - using default location (Butwal Ramnagar)",
      );
      // Fallback to a default location if geolocation takes too long
      setPosition([27.805, 83.465]); // Butwal Ramnagar coordinates
    }, 15000); // 15 second fallback

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timeout);
        console.log(
          "Location received:",
          pos.coords.latitude,
          pos.coords.longitude,
        );
        setPosition([pos.coords.latitude, pos.coords.longitude]);
      },
      (err) => {
        clearTimeout(timeout);
        console.error(
          "Geolocation error code:",
          err.code,
          "message:",
          err.message,
        );
        // Use default location as fallback
        console.log("Using fallback location (Butwal Ramnagar)");
        setPosition([27.805, 83.465]);
      },
      {
        timeout: 30000,
        maximumAge: 60000,
        enableHighAccuracy: false,
      },
    );
  }, []);

  // --- Helper to calculate distance between two lat/lng points in meters ---
  const getDistance = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ) => {
    const toRad = (v: number) => (v * Math.PI) / 180;
    const R = 6371000; // Earth radius in meters
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // --- Fetch nearby hospitals, police, fire stations ---
  useEffect(() => {
    if (!position) return;

    const fetchPlaces = async () => {
      try {
        const [lat, lng] = position;
        const radius = 3000;

        const overpassQuery = `
          [out:json];
          (
            node(around:${radius},${lat},${lng})["amenity"="hospital"];
            node(around:${radius},${lat},${lng})["amenity"="police"];
            node(around:${radius},${lat},${lng})["amenity"="fire_station"];
          );
          out;
        `;

        const url = `https://overpass.kumi.systems/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;
        const res = await fetch(url);
        const data = await res.json();

        const mapped: Place[] = data.elements.map((el: any) => {
          const dist = getDistance(lat, lng, el.lat, el.lon);
          return {
            id: el.id,
            lat: el.lat,
            lng: el.lon,
            name: el.tags?.name || el.tags?.amenity || "Unknown",
            type: el.tags?.amenity,
            distance: dist,
          };
        });
        // sort by nearest
        mapped.sort((a, b) => a.distance - b.distance);

        // keep top 10
        setPlaces(mapped.slice(0, 10));

        // --- Find nearest hospital ---
        const hospitals = mapped.filter((p) => p.type === "hospital");
        if (hospitals.length > 0) {
          const distances = hospitals.map((h) =>
            getDistance(lat, lng, h.lat, h.lng),
          );
          const minDist = Math.min(...distances);
          setNearestHospitalDistance(Math.round(minDist));
        }
      } catch (error) {
        console.error(error);
      }
    };

    fetchPlaces();
  }, [position]);

  // --- Helper to return icon based on type ---
  const getIcon = (type: "hospital" | "police" | "fire_station") =>
    new L.Icon({
      iconUrl:
        type === "hospital"
          ? "https://maps.google.com/mapfiles/ms/icons/red-dot.png"
          : type === "police"
            ? "https://maps.google.com/mapfiles/ms/icons/blue-dot.png"
            : "https://maps.google.com/mapfiles/ms/icons/orange-dot.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowUrl: markerShadow,
      shadowSize: [41, 41],
    });

  if (!position)
    return (
      <div className="w-screen h-screen flex flex-col bg-white">
        <div className="w-full h-40 border-2 flex gap-2 p-2 justify-center bg-white">
          <div className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-blue-500 rounded-3xl text-3xl text-center py-3 opacity-50">
            🚓 <div className="text-sm text-gray-300">Police</div>
            <div className="text-xl font-bold text-white">✆ 100</div>
          </div>
          <div className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-red-500 rounded-3xl text-3xl text-center py-3 opacity-50">
            🚑 <div className="text-sm text-gray-300">Ambulance</div>
            <div className="text-xl font-bold text-white">✆ 102</div>
          </div>
          <div className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-orange-500 rounded-3xl text-3xl text-center py-3 opacity-50">
            🚒<div className="text-sm text-gray-300">Fire brigade</div>
            <div className="text-xl font-bold text-white">✆ 101</div>
          </div>
          <div className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-red-700 rounded-3xl text-3xl text-center py-3.5 opacity-50">
            🆘<div className="text-sm text-gray-300">Emergency</div>
            <div className="text-xl font-bold text-white">✆ 112</div>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-800 mb-4">
              Loading your location...
            </div>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            <div className="text-gray-600 mt-4">
              Please grant location access if prompted
            </div>
          </div>
        </div>
      </div>
    );

  const [lat, lng] = position;

  const handleAPI = async (type: string) => {
    const res = await fetch("http://localhost:3000/api/v1/sos", {
      method: "POST",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        lat,
        lng,
        type,
      }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "error");
      // return
    }
    alert("SOS sent successfully");
  };
  const handleSOS = async (type: string) => {
    try {
      setLoading(true);
      await handleAPI(type);
      setLoading(false);
    } catch (error) {
      alert(error);
      setLoading(false);
    }
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-white">
      <div className="w-full h-40 border-2 flex gap-2 p-2  justify-center bg-white">
        <div
          onClick={() => handleSOS("police")}
          className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-blue-500 rounded-3xl text-3xl text-center py-3"
        >
          🚓 <div className="text-sm text-gray-300">Police</div>
          <div className="text-xl font-bold text-white">✆ 100</div>
        </div>
        <div
          onClick={() => handleSOS("hospital")}
          className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-red-500 rounded-3xl text-3xl text-center py-3"
        >
          🚑 <div className="text-sm text-gray-300">Ambulance</div>
          <div className="text-xl font-bold text-white">✆ 102</div>
        </div>
        <div
          onClick={() => handleSOS("fire")}
          className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-orange-500 rounded-3xl text-3xl text-center py-3"
        >
          🚒<div className="text-sm text-gray-300">Fire brigade</div>
          <div className="text-xl font-bold text-white">✆ 101</div>
        </div>
        <div
          onClick={() => handleSOS("emergency")}
          className="cursor-pointer w-[20.5%] h-full border-2 border-black border-none bg-red-700 rounded-3xl text-3xl text-center py-3.5"
        >
          🆘<div className="text-sm text-gray-300">Emergency</div>
          <div className="text-xl font-bold text-white">✆ 112</div>
        </div>
      </div>
      <div className="w-full px-[9%] py-3">
        <div className="flex gap-3">
          <button className="bg-gray-200 text-gray-500 px-4 py-2 text-sm rounded-4xl">
            ☰ All
          </button>
          <button className="bg-gray-200 text-gray-500 px-4 py-2 text-sm rounded-4xl">
            🏨 Hospital
          </button>
          <button className="bg-gray-200 text-gray-500 px-4 py-2 text-sm rounded-4xl">
            🚓 Police
          </button>
          <button className="bg-gray-200 text-gray-500 px-4 py-2 text-sm rounded-4xl">
            🚒 Fire Station
          </button>
        </div>
      </div>
      <div className="flex-1 px-[9%] pb-5 overflow-hidden">
        <div className="w-full h-full flex rounded-3xl relative gap-4">
          {loading && (
            <div className=" w-full h-full flex justify-center items-center bg-[#D1E8E4] absolute z-[9999]">
              <Lottie
                animationData={loadingAnim}
                loop={true}
                autoplay={true}
                style={{ width: "100%", height: "100%" }}
              />
            </div>
          )}
          <MapContainer
            center={position}
            zoom={15}
            style={{ width: "70%", height: "100%" }}
            className=" border rounded-3xl"
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

            {/* Your location */}
            <Marker position={position}>
              <Popup>
                You are here
                {nearestHospitalDistance && (
                  <div>Nearest hospital: {nearestHospitalDistance} m</div>
                )}
              </Popup>
            </Marker>

            {/* Accuracy circle */}
            <Circle
              center={position}
              radius={50}
              pathOptions={{
                color: "blue",
                fillColor: "blue",
                fillOpacity: 0.2,
              }}
            />

            {/* Nearby places */}
            {places.map((p) => (
              <Marker
                key={p.id}
                position={[p.lat, p.lng]}
                icon={getIcon(p.type)}
              >
                <Popup>
                  {p.name} ({p.type})
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          <div className="border  w-[30%] h-full flex flex-col gap-2 overflow-y-auto ">
            <div className="text-black font-semibold">
              Nearby ({places.length})
            </div>

            {places.map((p) => (
              <div
                key={p.id}
                className="border border-gray-400 font-extrabold  min-h-[70px] text-black px-3 rounded-xl bg-red-100 hover:bg-gray-100 transition cursor-pointer"
              >
                <div className="font-medium">{p.name}</div>
                <div className="text-xs text-gray-500 capitalize">{p.type}</div>
                <div className="text-sm text-blue-600">
                  {Math.round(p.distance)} m away
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Map;

// import React, { useEffect, useState } from "react";
// import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
// import L from "leaflet";
// import "leaflet/dist/leaflet.css";

// import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
// import markerIcon from "leaflet/dist/images/marker-icon.png";
// import markerShadow from "leaflet/dist/images/marker-shadow.png";

// delete (L.Icon.Default.prototype as any)._getIconUrl;
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl: markerIcon2x,
//   iconUrl: markerIcon,
//   shadowUrl: markerShadow,
// });

// // TypeScript interface
// interface Hospital {
//   id: number;
//   lat: number;
//   lng: number;
//   name: string;
// }

// const Dashboard1: React.FC = () => {
//   const [position, setPosition] = useState<[number, number] | null>(null);
//   const [hospitals, setHospitals] = useState<Hospital[]>([]);

//   useEffect(() => {
//     navigator.geolocation.getCurrentPosition(
//       (pos) => {
//         console.log("Position received:", pos);
//         setPosition([pos.coords.latitude, pos.coords.longitude]);
//       },
//       (err) => {
//         console.error(err);
//         alert("Please allow location access");
//       },
//     );
//   }, []);

//   // Fetch nearby hospitals from Overpass API
//   useEffect(() => {
//     if (!position) return;

//     const fetchHospitals = async () => {
//       try {
//         const [lat, lng] = position;
//         const radius = 3000; // in meters (3km)
//      const overpassQuery = `
//   [out:json];
//   (
//     node(around:${radius},${lat},${lng})["amenity"="hospital"];
//     node(around:${radius},${lat},${lng})["amenity"="police"];
//     node(around:${radius},${lat},${lng})["amenity"="fire_station"];
//   );
//   out;
// `;
//         const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;
//         const response = await fetch(url);
//         const data = await response.json();

//         // Map data to Hospital type
//         const mapped: Hospital[] = data.elements.map((el: any) => ({
//           id: el.id,
//           lat: el.lat,
//           lng: el.lon,
//           name: el.tags?.name || "Unknown Hospital",
//         }));

//         setHospitals(mapped);
//       } catch (error) {
//         console.error(error);
//       }
//     };

//     fetchHospitals();
//   }, [position]);

//   if (!position) return <div>Loading your location..</div>;

//   return (
//     <div className="w-screen h-screen">
//       <MapContainer
//         center={position}
//         zoom={14}
//         style={{ width: "100%", height: "100%" }}
//         className="relative z-0"
//       >
//         <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

//         <Marker position={position}>
//           <Popup>Your location</Popup>
//         </Marker>

//         <Circle
//           center={position}
//           radius={50}
//           pathOptions={{ color: "blue", fillColor: "blue", fillOpacity: 0.2 }}
//         />

//         {hospitals.map((h) => (
//           <Marker key={h.id} position={[h.lat, h.lng]}>
//             <Popup>{h.name}</Popup>
//           </Marker>
//         ))}
//       </MapContainer>
//     </div>
//   );
// };

// export default Dashboard1;
