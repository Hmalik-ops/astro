import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);

    const closeMenu = () => setIsOpen(false);
    const toggleMenu = () => setIsOpen(!isOpen);

    const styles = `
        .navbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background-color: #2c3e50;
            padding: 1rem 1.5rem;
            font-family: sans-serif;
            position: sticky;
            top: 0;
            z-index: 1000;
        }
        .nav-brand { font-size: 1.5rem; font-weight: bold; color: white; text-decoration: none; }
        .nav-menu { display: flex; list-style: none; margin: 0; padding: 0; gap: 1.5rem; }
        .nav-link { color: white; text-decoration: none; transition: color 0.3s ease-in-out; }
        .nav-link:hover { color: #3498db; }
        .hamburger { display: none; cursor: pointer; }
        .bar { display: block; width: 25px; height: 3px; margin: 5px auto; transition: all 0.3s; background-color: white; }
        @media (max-width: 820px) {
            .hamburger { display: block; }
            .hamburger.active .bar:nth-child(2) { opacity: 0; }
            .hamburger.active .bar:nth-child(1) { transform: translateY(8px) rotate(45deg); }
            .hamburger.active .bar:nth-child(3) { transform: translateY(-8px) rotate(-45deg); }
            .nav-menu {
                position: fixed; left: -100%; top: 68px; flex-direction: column;
                background-color: #2c3e50; width: 100%; text-align: center;
                transition: 0.3s; gap: 0; padding: 1rem 0;
            }
            .nav-item { padding: 0.5rem 0; }
            .nav-menu.active { left: 0; }
        }
    `;

    return (
        <>
            <style>{styles}</style>
            <nav className="navbar">
                <Link to="/" className="nav-brand" onClick={closeMenu}>
                    Stardust
                </Link>
                <div className={`hamburger ${isOpen ? 'active' : ''}`} onClick={toggleMenu}>
                    <span className="bar"></span>
                    <span className="bar"></span>
                    <span className="bar"></span>
                </div>
                <ul className={`nav-menu ${isOpen ? 'active' : ''}`}>
                    <li className="nav-item">
                        <Link to="/" className="nav-link" onClick={closeMenu}>Home</Link>
                    </li>
                    <li className="nav-item">
                        <Link to="/trajectory" className="nav-link" onClick={closeMenu}>Trajectory</Link>
                    </li>
                    <li className="nav-item">
                        <Link to="/3d-simulator" className="nav-link" onClick={closeMenu}>3D Simulator</Link>
                    </li>
                    <li className="nav-item">
                        <Link to="/consequences" className="nav-link" onClick={closeMenu}>Consequences</Link>
                    </li>
                    <li className="nav-item">
                        <Link to="/about" className="nav-link" onClick={closeMenu}>About</Link>
                    </li>
                </ul>
            </nav>
        </>
    );
};

export default Navbar;