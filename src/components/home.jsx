import React, { useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Stars, Html } from '@react-three/drei';
import * as THREE from 'three';
import { TextureLoader } from 'three';

// --- Earth Globe Component ---
function EarthGlobe() {
  const meshRef = useRef();
  // Load Earth textures
  const [earthTexture, earthBump, earthSpec] = useLoader(TextureLoader, [
    '/textures/earth_atmos_2048.jpg', // Main color texture
    '/textures/earth_bump_2048.jpg',   // For elevation details (bump map)
    '/textures/earth_specular_2048.jpg' // For water/land shininess (specular map)
  ]);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.001; // Slower rotation for the globe
    }
  });

  return (
    <mesh ref={meshRef} scale={[2.5, 2.5, 2.5]}>
      <sphereGeometry args={[1, 64, 64]} /> {/* Increased segments for smoother sphere */}
      <meshPhongMaterial
        map={earthTexture}
        bumpMap={earthBump}
        bumpScale={0.05} // Adjust for desired bump effect
        specularMap={earthSpec}
        specular={new THREE.Color('grey')} // Color of the specular reflection
        shininess={10} // How shiny the surface is
      />
    </mesh>
  );
}

// --- Asteroid with Golden Trajectory Component ---
function AsteroidWithTrajectory({ orbitRadius, orbitSpeed, color }) {
  const asteroidRef = useRef();
  const lineRef = useRef();

  // Create a glowing material for the trajectory
  const trajectoryMaterial = useMemo(() => new THREE.LineBasicMaterial({
    color: new THREE.Color('#FFD700'), // Golden color
    linewidth: 2, // Thicker line
    blending: THREE.AdditiveBlending, // For a glowing effect
  }), []);

  // Create points for the circular trajectory
  const points = useMemo(() => {
    const numPoints = 64; // Number of segments in the circle
    const path = new THREE.Path();
    path.absarc(0, 0, orbitRadius, 0, Math.PI * 2, false); // Draw a circle
    return path.getPoints(numPoints);
  }, [orbitRadius]);

  useFrame(({ clock }) => {
    if (asteroidRef.current) {
      const time = clock.getElapsedTime() * orbitSpeed;
      // Calculate asteroid's position on the circle
      asteroidRef.current.position.x = Math.cos(time) * orbitRadius;
      asteroidRef.current.position.z = Math.sin(time) * orbitRadius;
      asteroidRef.current.position.y = Math.sin(time * 0.5) * 0.5; // Slight up/down movement
    }
  });

  return (
    <group>
      {/* Asteroid Mesh */}
      <mesh ref={asteroidRef}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color={color} roughness={0.7} metalness={0.9} />
      </mesh>
      {/* Trajectory Line */}
      <line ref={lineRef}>
        <bufferGeometry attach="geometry" >
          <bufferAttribute
            attach="attributes-position"
            array={new Float32Array(points.flatMap(p => [p.x, p.y, 0]))}
            itemSize={3}
          />
        </bufferGeometry>
        <primitive attach="material" object={trajectoryMaterial} />
      </line>
    </group>
  );
}

// Main Home Page Component
const HomePage = () => {
  // --- STYLES ---
  const containerStyle = {
    display: 'flex',
    width: '100%',
    height: 'calc(100vh - 70px)', // Adjust height based on your navbar
    backgroundColor: '#000018', // Darker background
    color: 'white',
    fontFamily: 'sans-serif',
    overflow: 'hidden', // Prevent scrollbars from layout issues
  };

  const leftColumnStyle = {
    width: '40%',
    padding: '2rem 3rem',
    overflowY: 'auto', // Scrollable if content is long
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center', // Vertically center content
  };

  const rightColumnStyle = {
    width: '60%',
    height: '100%',
  };
  
  const titleStyle = {
    fontSize: '2.8rem',
    marginBottom: '1rem',
    borderBottom: '2px solid #3498db',
    paddingBottom: '0.5rem',
    lineHeight: '1.2',
  };
  
  const subtitleStyle = {
    fontSize: '1.5rem',
    color: '#a0a0a0',
    marginBottom: '1.5rem',
  };

  const textStyle = {
    fontSize: '1.1rem',
    lineHeight: '1.7',
    marginBottom: '1rem',
  };

  const buttonStyle = {
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    padding: '0.8rem 1.5rem',
    fontSize: '1.2rem',
    borderRadius: '5px',
    cursor: 'pointer',
    marginTop: '1.5rem',
    transition: 'background-color 0.3s ease',
  };

  return (
    <div style={containerStyle}>
      {/* --- LEFT COLUMN for Details --- */}
      <div style={leftColumnStyle}>
        <h1 style={titleStyle}>Impactor-2025</h1>
        <h2 style={subtitleStyle}>Asteroid Impact Visualization Platform</h2>
        <p style={textStyle}>
          Welcome to a new era of planetary defense. **Impactor-2025** offers an interactive simulation and visualization tool that models asteroid impact scenarios. By combining real-time asteroid data from **NASA** with detailed geological data from **USGS**, we bring the cosmos to your fingertips.
        </p>
        <p style={textStyle}>
          Explore potential impact zones, visualize asteroid trajectories with stunning clarity, and understand the real-world consequences – from crater size and shockwave radius to tsunami generation.
        </p>
        <button style={buttonStyle} onMouseOver={e => e.target.style.backgroundColor = '#2980b9'} onMouseOut={e => e.target.style.backgroundColor = '#3498db'}>
          Launch Simulator
        </button>
      </div>

      {/* --- RIGHT COLUMN for 3D Globe --- */}
      <div style={rightColumnStyle}>
        <Canvas camera={{ position: [0, 0, 10], fov: 60 }}>
          <Suspense fallback={<Html center><div style={{color:'white'}}>Loading 3D...</div></Html>}>
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} intensity={1.5} />
            <directionalLight position={[-5, 5, 5]} intensity={0.8} />

            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade />
            
            <EarthGlobe />
            
            {/* Multiple asteroids with varying orbits */}
            <AsteroidWithTrajectory orbitRadius={4} orbitSpeed={0.5} color="grey" />
            <AsteroidWithTrajectory orbitRadius={6} orbitSpeed={0.3} color="silver" />
            <AsteroidWithTrajectory orbitRadius={8} orbitSpeed={0.2} color="orange" />
            
            <OrbitControls 
              enablePan={true} 
              enableZoom={true} 
              enableRotate={true} 
              minDistance={5}
              maxDistance={25}
            />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
};

export default HomePage;