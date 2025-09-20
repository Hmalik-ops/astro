import React, { useState, useRef, useMemo, Suspense, useEffect } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Html, Text, Decal } from '@react-three/drei';
import * as THREE from 'three';
import { TextureLoader } from 'three';

// --- Helper Components ---

// 3D Asteroid Model
function AsteroidModel({ scale = 1 }) {
    const meshRef = useRef();
    const [texture, bumpMap] = useLoader(TextureLoader, [
        '/textures/asteroid_texture.jpg',
        '/textures/asteroid_texture.jpg'
    ]);
    useFrame(() => {
        if(meshRef.current) {
            meshRef.current.rotation.y += 0.005;
            meshRef.current.rotation.x += 0.002;
        }
    });
    return (
        <mesh ref={meshRef} scale={scale} castShadow>
            <sphereGeometry args={[1, 32, 32]} />
            <meshStandardMaterial 
                map={texture}
                bumpMap={bumpMap}
                bumpScale={0.05}
                roughness={0.9}
                metalness={0.2}
            />
        </mesh>
    );
}

// Renders a persistent crater on the globe using a Decal.
function PersistentCrater({ position, diameter }) {
    const [craterTexture] = useLoader(TextureLoader, ['/textures/crater.png']);
    const euler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
    const quaternion = useMemo(() => new THREE.Quaternion(), []);
    
    const normal = position.clone().normalize();
    euler.setFromQuaternion(quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal));
    
    return (
        <Decal position={position} rotation={euler} scale={[diameter * 0.1, diameter * 0.1, 1]}>
            <meshStandardMaterial
                map={craterTexture}
                polygonOffset
                polygonOffsetFactor={-1}
                transparent
                depthTest={false}
                opacity={0.9}
            />
        </Decal>
    );
}


// Earth Globe
function EarthGlobe({ onGlobeClick, lastImpactData }) {
  const meshRef = useRef();
  const [colorMap, bumpMap, specMap] = useLoader(TextureLoader, [
    '/textures/earth_atmos_2048.jpg',
    '/textures/earth_bump_2048.jpg',
    '/textures/earth_specular_2048.jpg',
  ]);
  const handleClick = (event) => {
    event.stopPropagation();
    const { point } = event;
    const spherical = new THREE.Spherical().setFromCartesianCoords(point.x, point.y, point.z);
    const latitude = THREE.MathUtils.radToDeg(Math.PI / 2 - spherical.phi);
    const longitude = THREE.MathUtils.radToDeg(-spherical.theta);
    onGlobeClick({ lat: latitude, lon: longitude });
  };
  return (
    <mesh ref={meshRef} onClick={handleClick} receiveShadow>
      <sphereGeometry args={[2.5, 64, 64]} />
      <meshPhongMaterial map={colorMap} bumpMap={bumpMap} bumpScale={0.02} specularMap={specMap} specular={new THREE.Color('grey')} />
      {/* Decal ko Mesh ke andar render karna zaroori hai */}
      {lastImpactData && <PersistentCrater position={lastImpactData.position} diameter={lastImpactData.diameter} />}
    </mesh>
  );
}

// Impact Location Marker
function ImpactMarker({ position }) {
    return (
        <mesh position={position}>
            <torusGeometry args={[0.05, 0.008, 16, 32]} />
            <meshBasicMaterial color="red" />
        </mesh>
    );
}

// 3D Impact Animation Sequence
function ImpactAnimation({ status, impactPosition, results }) {
  const asteroidRef = useRef();
  const impactLightRef = useRef();
  const { camera, controls } = useThree();
  const initialCameraPos = useMemo(() => camera.position.clone(), []);
  const startPosition = useMemo(() => new THREE.Vector3(15, 8, 15), []);

  useFrame((state) => {
    const { clock } = state;
    if (status.type === 'animating') {
      asteroidRef.current.position.lerpVectors(startPosition, impactPosition, status.progress);
    }
    if (status.type === 'impacted') {
      const timeSinceImpact = clock.getElapsedTime() - status.impactTime;
      if (timeSinceImpact < 0.5) {
        if(controls) controls.enabled = false;
        camera.position.x = initialCameraPos.x + (Math.random() - 0.5) * 0.15;
        camera.position.y = initialCameraPos.y + (Math.random() - 0.5) * 0.15;
      } else if (camera.position.distanceTo(initialCameraPos) > 0.01) {
        camera.position.lerp(initialCameraPos, 0.1);
        if(controls) controls.enabled = true;
      } else {
        if(controls) controls.enabled = true;
      }
      if (timeSinceImpact < 1.0) {
        impactLightRef.current.intensity = Math.sin(timeSinceImpact * Math.PI) * 20;
      } else {
        impactLightRef.current.intensity = 0;
      }
    }
  });

  return (
    <>
      <group ref={asteroidRef} position={startPosition} visible={status.type === 'animating'}>
          <AsteroidModel scale={0.15} />
      </group>
      <group position={impactPosition}>
        <pointLight ref={impactLightRef} color="orange" intensity={0} distance={15} />
      </group>
    </>
  );
}

// Naya: 2D Map par impact aur shockwave ka animation
function MapSimulationView({ lat, lon, results }) {
    const [animationState, setAnimationState] = useState({ craterOpacity: 0, shockwaveScale: 0 });
    // Using OpenStreetMap for a reliable, token-free map
    const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lon-2},${lat-2},${lon+2},${lat+2}&layer=mapnik&marker=${lat},${lon}`;

    useEffect(() => {
        // Animation sequence on the 2D map
        const craterTimer = setTimeout(() => setAnimationState(s => ({ ...s, craterOpacity: 1 })), 100);
        const shockwaveTimer = setTimeout(() => setAnimationState(s => ({ ...s, shockwaveScale: 1 })), 600);
        return () => {
            clearTimeout(craterTimer);
            clearTimeout(shockwaveTimer);
        };
    }, []);

    const craterDiameterPixels = Math.min(Math.max(results.craterDiameter * 15, 20), 250);
    const shockwaveDiameterPixels = Math.min(Math.max(results.shockwaveRadius * 50, 100), 700);

    const containerStyle = { position: 'relative', width: '100%', height: '100%', overflow: 'hidden' };
    const iframeStyle = { border: 'none', position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' };
    const overlayStyle = { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', borderRadius: '50%'};
    const craterStyle = { ...overlayStyle, width: `${craterDiameterPixels}px`, height: `${craterDiameterPixels}px`, background: 'radial-gradient(circle, rgba(0,0,0,0.9) 50%, rgba(56,44,33,0.8) 80%, rgba(255,255,255,0) 100%)', transition: 'opacity 0.5s ease-in, width 0.5s ease-in, height 0.5s ease-in', opacity: animationState.craterOpacity, boxShadow: 'inset 0 0 20px #000' };
    const shockwaveStyle = { ...overlayStyle, width: `${shockwaveDiameterPixels * animationState.shockwaveScale}px`, height: `${shockwaveDiameterPixels * animationState.shockwaveScale}px`, border: '3px solid rgba(255, 255, 255, 0.7)', background: 'rgba(255, 180, 0, 0.2)', transition: 'all 2s cubic-bezier(0.25, 1, 0.5, 1)', opacity: 1 - animationState.shockwaveScale };

    return (
        <div style={containerStyle}>
             <iframe
                width="100%"
                height="100%"
                frameBorder="0"
                scrolling="no"
                src={mapUrl}
                style={iframeStyle}
                title="Impact Location Map"
            ></iframe>
            <div style={craterStyle}></div>
            <div style={shockwaveStyle}></div>
        </div>
    );
}


// --- Mukhya Simulator Page Component ---

const Simulator = () => {
  const [params, setParams] = useState({ diameter: 100, speed: 20, angle: 45, lat: 27.17, lon: 78.04 });
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState({ type: 'idle', progress: 0, impactTime: 0 });
  const [view, setView] = useState('3d');
  const [lastImpactData, setLastImpactData] = useState(null);
  const animationFrameRef = useRef();

  const impactPosition = useMemo(() => {
    const radius = 2.5;
    const latRad = params.lat * (Math.PI / 180);
    const lonRad = -params.lon * (Math.PI / 180);
    const x = radius * Math.cos(latRad) * Math.cos(lonRad);
    const y = radius * Math.sin(latRad);
    const z = radius * Math.cos(latRad) * Math.sin(lonRad);
    return new THREE.Vector3(x, y, z);
  }, [params.lat, params.lon]);

  const handleGlobeClick = ({ lat, lon }) => {
    if (status.type === 'idle') setParams(prev => ({ ...prev, lat, lon }));
  };

  const handleLaunch = () => {
    const mass = 3000 * (4/3) * Math.PI * Math.pow(params.diameter / 2, 3);
    const velocity = params.speed * 1000;
    const impactEnergy = 0.5 * mass * Math.pow(velocity, 2) * Math.sin(params.angle * Math.PI / 180);
    const megatons = impactEnergy / 4.184e15;
    const calculatedResults = {
      impactEnergy: megatons.toFixed(2),
      craterDiameter: (0.02 * Math.pow(megatons, 0.29)).toFixed(2),
      shockwaveRadius: (2.5 * Math.pow(megatons, 1/3)).toFixed(2),
      earthquakeMagnitude: (0.67 * Math.log10(impactEnergy) - 5.87).toFixed(2),
    };
    setResults(calculatedResults);
    setLastImpactData({ position: impactPosition, diameter: calculatedResults.craterDiameter });

    const startTime = performance.now();
    const duration = 2000;
    const animate = (currentTime) => {
      const elapsedTime = currentTime - startTime;
      const progress = elapsedTime / duration;
      if (progress < 1) {
        setStatus({ type: 'animating', progress, impactTime: 0 });
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        setStatus({ type: 'impacted', progress: 1, impactTime: performance.now() / 1000 });
        setTimeout(() => setView('2d'), 1000);
      }
    };
    animationFrameRef.current = requestAnimationFrame(animate);
  };
  
  const handleReset = () => {
    setResults(null);
    setStatus({ type: 'idle', progress: 0, impactTime: 0 });
    setView('3d');
    setLastImpactData(null);
    cancelAnimationFrame(animationFrameRef.current);
  };

  // --- STYLES ---
  const pageStyle = { display: 'flex', height: 'calc(100vh - 70px)', background: 'black', color: 'white' };
  const panelStyle = { width: '30%', minWidth: '350px', padding: '1.5rem', background: '#111', overflowY: 'auto', borderRight: '1px solid #333' };
  const canvasContainerStyle = { width: '70%', height: '100%' };
  const inputGroupStyle = { marginBottom: '1.2rem' };
  const labelStyle = { display: 'block', marginBottom: '0.5rem', color: '#aaa', fontSize: '0.9rem' };
  const sliderStyle = { width: '100%' };
  const buttonStyle = { width: '100%', padding: '0.8rem', fontSize: '1.2rem', background: '#007bff', border: 'none', color: 'white', borderRadius: '5px', cursor: 'pointer', marginTop: '1rem' };
  const resultCardStyle = { background: '#222', padding: '1rem', borderRadius: '5px', marginBottom: '1rem' };
  const resultTitleStyle = { margin: 0, color: '#007bff', fontSize: '1rem' };
  const resultValueStyle = { margin: '0.2rem 0 0 0', fontSize: '1.5rem' };

  return (
    <div style={pageStyle}>
      <div style={panelStyle}>
        {!results ? (
          <>
            <h2 style={{marginTop: 0}}>Impact Parameters</h2>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Asteroid Diameter: {params.diameter} m</label>
              <input type="range" min="10" max="10000" step="10" value={params.diameter} style={sliderStyle} onChange={e => setParams({...params, diameter: Number(e.target.value)})} />
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Impact Speed: {params.speed} km/s</label>
              <input type="range" min="11" max="72" value={params.speed} style={sliderStyle} onChange={e => setParams({...params, speed: Number(e.target.value)})} />
            </div>
            <div style={inputGroupStyle}>
              <label style={labelStyle}>Impact Angle: {params.angle}°</label>
              <input type="range" min="5" max="90" value={params.angle} style={sliderStyle} onChange={e => setParams({...params, angle: Number(e.target.value)})} />
            </div>
            <div style={{...inputGroupStyle, background: '#222', padding: '1rem', borderRadius: '5px'}}>
              <label style={labelStyle}>IMPACT LOCATION (Click on Globe)</label>
              <p style={{margin: 0}}>Lat: {params.lat.toFixed(2)}, Lon: {params.lon.toFixed(2)}</p>
            </div>
            <button style={buttonStyle} onClick={handleLaunch}>LAUNCH</button>
          </>
        ) : (
          <>
            <h2 style={{marginTop: 0}}>Impact Dashboard</h2>
            <div style={resultCardStyle}>
              <h3 style={resultTitleStyle}>💥 Impact Energy</h3>
              <p style={resultValueStyle}>{results.impactEnergy} Megatons</p>
            </div>
            <div style={resultCardStyle}>
              <h3 style={resultTitleStyle}>☄️ Crater Dimensions</h3>
              <p style={resultValueStyle}>{results.craterDiameter} km Diameter</p>
            </div>
            <div style={resultCardStyle}>
              <h3 style={resultTitleStyle}>💨 Shockwave</h3>
              <p style={resultValueStyle}>{results.shockwaveRadius} km Radius</p>
            </div>
            <div style={resultCardStyle}>
              <h3 style={resultTitleStyle}>🌍 Seismic Impact</h3>
              <p style={resultValueStyle}>{results.earthquakeMagnitude} Magnitude</p>
            </div>
            <button style={{...buttonStyle, background: '#6c757d'}} onClick={handleReset}>New Simulation</button>
          </>
        )}
      </div>

      <div style={canvasContainerStyle}>
        {view === '3d' ? (
          <Canvas camera={{ position: [0, 0, 8], fov: 45 }} shadows>
            <Suspense fallback={<Html center><Text color="white">Loading 3D Assets...</Text></Html>}>
              <directionalLight castShadow position={[10, 20, 15]} intensity={1.5} />
              <ambientLight intensity={0.3} />
              <Stars radius={300} count={5000} factor={5} />
              <EarthGlobe onGlobeClick={handleGlobeClick} lastImpactData={lastImpactData} />
              {status.type === 'idle' && <ImpactMarker position={impactPosition} />}
              {status.type !== 'idle' && <ImpactAnimation status={status} impactPosition={impactPosition} results={results || {}} />}
              <OrbitControls 
                  enablePan={false}
                  enableZoom={true} 
                  enableRotate={true} 
                  minDistance={2.55} 
                  maxDistance={50}
                  enableDamping={true}
                  dampingFactor={0.05}
              />
            </Suspense>
          </Canvas>
        ) : (
          results && <MapSimulationView lat={params.lat} lon={params.lon} results={results} />
        )}
      </div>
    </div>
  );
};

export default Simulator;




