import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ==========================================
// CONFIGURATION & CONSTANTS
// ==========================================
const API_URL = '/predict';

// Deterministic Mapping. Visual attributes tuned for Three.js generation.
const STAR_MAP = {
    "Red Dwarf": { sector: "M-01", pos: new THREE.Vector3(40, -10, -50), color: 0xff4422, size: 2, attributes: { corona: 2.5, particles: 200 } },
    "Brown Dwarf": { sector: "BD-02", pos: new THREE.Vector3(-30, -20, -40), color: 0x8b4513, size: 1.5, attributes: { corona: 1.8, particles: 100 } },
    "White Dwarf": { sector: "WD-03", pos: new THREE.Vector3(0, 30, -80), color: 0xddffff, size: 0.8, attributes: { corona: 1.5, particles: 300 } },
    "Main Sequence": { sector: "MS-04", pos: new THREE.Vector3(60, 20, -100), color: 0xffd700, size: 4, attributes: { corona: 5, particles: 400 } },
    "Super Giants": { sector: "SG-05", pos: new THREE.Vector3(-80, 40, -150), color: 0xff3300, size: 15, attributes: { corona: 18, particles: 800 } },
    "Hyper Giants": { sector: "HG-06", pos: new THREE.Vector3(20, 80, -250), color: 0x4488ff, size: 25, attributes: { corona: 35, particles: 1200 } }
};

// ==========================================
// STATE MACHINE
// ==========================================
// States: IDLE, ANALYZING, TRAVELING, ARRIVING, REVEAL, VIEWING, ERROR
let currentState = 'IDLE';
let currentStellarData = null;
let predictedTargetType = null;
let targetStarGroup = null; // Generated dynamically

// Camera/Nav Timeline State
const navState = {
    active: false,
    startTime: 0,
    duration: 5000, // 5 seconds travel
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startLookAt: new THREE.Vector3(),
    endLookAt: new THREE.Vector3(),
    currentLookAt: new THREE.Vector3(0,0,-100)
};

// ==========================================
// DOM ELEMENTS
// ==========================================
const ui = {
    console: document.getElementById('input-console'),
    analyzing: document.getElementById('analyzing-overlay'),
    error: document.getElementById('error-overlay'),
    results: document.getElementById('results-panel'),
    hud: document.getElementById('nav-hud'),
    reticle: document.getElementById('center-reticle'),
    terminal: document.getElementById('terminal-log'),
    progress: document.getElementById('analysis-progress'),
    form: document.getElementById('stellar-form'),
    btnSubmit: document.querySelector('.btn-primary'),
    // Telemetry text
    cx: document.getElementById('coord-x'),
    cy: document.getElementById('coord-y'),
    cz: document.getElementById('coord-z'),
    cdist: document.getElementById('nav-dist'),
    cstat: document.getElementById('nav-status')
};

// ==========================================
// THREE.JS ENGINE SETUP
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020617);
scene.fog = new THREE.FogExp2(0x020617, 0.0015);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 5000);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Performance optimization
container.appendChild(renderer.domElement);

// Cinematic Post-Processing
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.2, 0.5, 0.2);
const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// ==========================================
// ENVIRONMENT GENERATION
// ==========================================
const envGroup = new THREE.Group();
scene.add(envGroup);

// Create beautiful circular soft texture for stars programmatically
function createPointTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(canvas);
}
const starTexture = createPointTexture();

// 1. Deep Space Background Stars (optimized BufferGeometry)
function createBackgroundStars() {
    const geo = new THREE.BufferGeometry();
    const count = 3000;
    const pos = new Float32Array(count * 3);
    for(let i=0; i < count*3; i++) { pos[i] = (Math.random() - 0.5) * 2000; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ 
        size: 2.5, 
        color: 0x88ccff, 
        transparent: true, 
        opacity: 0.8, 
        sizeAttenuation: true, 
        map: starTexture,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    return new THREE.Points(geo, mat);
}
envGroup.add(createBackgroundStars());

// 2. Procedural Spiral Galaxy
function createGalaxy() {
    const params = { count: 12000, branches: 5, radius: 450, spin: 1.2, randomness: 0.2, randomnessPower: 3, insideColor: 0x06b6d4, outsideColor: 0x1e3a8a };
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(params.count * 3);
    const colors = new Float32Array(params.count * 3);
    const colorInside = new THREE.Color(params.insideColor);
    const colorOutside = new THREE.Color(params.outsideColor);

    for(let i = 0; i < params.count; i++) {
        const i3 = i * 3;
        const radius = Math.random() * params.radius;
        const branchAngle = (i % params.branches) / params.branches * Math.PI * 2;
        const spinAngle = radius * params.spin / params.radius;

        const randomX = Math.pow(Math.random(), params.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * params.randomness * radius;
        const randomY = Math.pow(Math.random(), params.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * params.randomness * radius;
        const randomZ = Math.pow(Math.random(), params.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * params.randomness * radius;

        positions[i3] = Math.cos(branchAngle + spinAngle) * radius + randomX;
        positions[i3+1] = randomY; // Flattened Y for spiral disc
        positions[i3+2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;

        const mixedColor = colorInside.clone();
        mixedColor.lerp(colorOutside, radius / params.radius);
        colors[i3] = mixedColor.r;
        colors[i3+1] = mixedColor.g;
        colors[i3+2] = mixedColor.b;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    const material = new THREE.PointsMaterial({ 
        size: 3.0, 
        sizeAttenuation: true, 
        depthWrite: false, 
        blending: THREE.AdditiveBlending, 
        vertexColors: true,
        map: starTexture,
        transparent: true
    });
    const galaxy = new THREE.Points(geometry, material);
    galaxy.position.set(0, -100, -800);
    galaxy.rotation.x = 0.2;
    return galaxy;
}
const galaxy = createGalaxy();
envGroup.add(galaxy);

// Hyperspace Warp Lines (invisible initially)
const warpGeo = new THREE.BufferGeometry();
const warpPos = new Float32Array(500 * 3);
for(let i=0; i<1500; i++) { warpPos[i] = (Math.random() - 0.5) * 100; }
warpGeo.setAttribute('position', new THREE.BufferAttribute(warpPos, 3));
const warpMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0 });
const warpLines = new THREE.LineSegments(warpGeo, warpMat);
scene.add(warpLines);

// ==========================================
// TARGET STAR GENERATION (Dynamic)
// ==========================================
function createTargetStar(type) {
    if (targetStarGroup) destroyTargetStar();
    
    const config = STAR_MAP[type];
    targetStarGroup = new THREE.Group();
    targetStarGroup.position.copy(config.pos);
    targetStarGroup.scale.set(0.01, 0.01, 0.01); // Start tiny for Reveal Phase
    
    // 1. Solid Core
    const coreGeo = new THREE.SphereGeometry(config.size, 64, 64); // Increased geometry detail
    const coreMat = new THREE.MeshStandardMaterial({ 
        color: config.color, emissive: config.color, emissiveIntensity: 2.0, roughness: 0.4
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    targetStarGroup.add(core);

    // 2. Glowing Corona (Additive Blending)
    const coronaGeo = new THREE.SphereGeometry(config.attributes.corona, 64, 64);
    const coronaMat = new THREE.MeshBasicMaterial({
        color: config.color, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const corona = new THREE.Mesh(coronaGeo, coronaMat);
    targetStarGroup.add(corona);

    // 3. Activity Particles
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(config.attributes.particles * 3);
    for(let i=0; i<config.attributes.particles * 3; i++) {
        pPos[i] = (Math.random() - 0.5) * (config.size * 3.5);
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ 
        color: 0xffffff, size: 0.15, transparent: true, blending: THREE.AdditiveBlending, map: starTexture, depthWrite: false 
    });
    const particles = new THREE.Points(pGeo, pMat);
    particles.userData.rotationSpeed = (Math.random() - 0.5) * 0.03;
    targetStarGroup.add(particles);

    // 4. PointLight
    const light = new THREE.PointLight(config.color, 4, config.size * 40);
    targetStarGroup.add(light);

    scene.add(targetStarGroup);
}

function destroyTargetStar() {
    if(!targetStarGroup) return;
    // Proper Three.js memory cleanup
    targetStarGroup.children.forEach(child => {
        if(child.geometry) child.geometry.dispose();
        if(child.material) {
            if(Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
        }
        if(child.isLight) child.dispose();
    });
    scene.remove(targetStarGroup);
    targetStarGroup = null;
}

// ==========================================
// ANIMATION LOOP
// ==========================================
const clock = new THREE.Clock();

// Custom easing function for cinematic movement (smoothstep variation)
function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

function animate() {
    requestAnimationFrame(animate);
    const time = clock.getElapsedTime();
    const delta = clock.getDelta();

    // Idle Environment Rotation
    if(currentState === 'IDLE' || currentState === 'ANALYZING' || currentState === 'ERROR') {
        camera.position.lerp(new THREE.Vector3(0,0,0), 0.02);
        navState.currentLookAt.set(Math.sin(time * 0.05) * 10, Math.cos(time * 0.05) * 10, -100);
        camera.lookAt(navState.currentLookAt);
        envGroup.rotation.y = time * 0.01;
    }

    // Navigation Timeline Logic
    if (navState.active) {
        const elapsed = performance.now() - navState.startTime;
        let progress = Math.min(elapsed / navState.duration, 1.0);
        const ease = easeInOutCubic(progress);

        // Move Camera
        camera.position.lerpVectors(navState.startPos, navState.endPos, ease);
        
        // Look At Target
        navState.currentLookAt.lerpVectors(navState.startLookAt, navState.endLookAt, ease);
        camera.lookAt(navState.currentLookAt);

        // Hyperspace visual effects
        if (progress > 0.1 && progress < 0.9) {
            warpMat.opacity = Math.sin(progress * Math.PI) * 0.5; // Fade in and out
            warpLines.position.copy(camera.position);
            warpLines.rotation.z = time * 2;
            bloomPass.strength = 1.2 + (Math.sin(progress * Math.PI) * 1.5); // Bloom burst
            ui.cstat.innerText = 'HYPERSPACE TRAVEL';
        } else {
            warpMat.opacity = 0;
        }

        // Distance Update
        const dist = camera.position.distanceTo(navState.endLookAt);
        ui.cdist.innerText = dist > 10 ? `${(dist * 1450).toFixed(0)} LY` : 'ARRIVING';

        // Trigger Arrival
        if (progress === 1.0) {
            navState.active = false;
            bloomPass.strength = 1.2;
            triggerArrivalReveal();
        }
    }

    // Target Star Animation (if exists)
    if (targetStarGroup) {
        // Rotate corona and particles
        targetStarGroup.children[1].rotation.y += 0.005;
        targetStarGroup.children[1].rotation.z += 0.002;
        targetStarGroup.children[2].rotation.y += targetStarGroup.children[2].userData.rotationSpeed;
        targetStarGroup.children[2].rotation.x += 0.001;

        // Reveal scale-up animation
        if(currentState === 'REVEAL') {
            targetStarGroup.scale.lerp(new THREE.Vector3(1,1,1), 0.05);
        }
    }

    // Update Telemetry HUD
    ui.cx.innerText = camera.position.x.toFixed(2);
    ui.cy.innerText = camera.position.y.toFixed(2);
    ui.cz.innerText = camera.position.z.toFixed(2);

    composer.render();
}
animate();

// ==========================================
// RESIZE HANDLER
// ==========================================
let resizeTimeout;
window.addEventListener('resize', () => {
    if (resizeTimeout) clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
    }, 150);
});

// ==========================================
// UI / STATE MANAGEMENT
// ==========================================

function switchState(newState) {
    currentState = newState;
    
    // Hide all panels
    ui.console.classList.remove('active');
    ui.analyzing.classList.add('hidden');
    ui.error.classList.remove('active');
    ui.results.classList.remove('active');
    ui.reticle.classList.remove('active');

    setTimeout(() => {
        // Ensure hidden after fade
        if(currentState !== 'IDLE') ui.console.classList.add('hidden');
        if(currentState !== 'ERROR') ui.error.classList.add('hidden');
        if(currentState !== 'VIEWING' && currentState !== 'REVEAL') ui.results.classList.add('hidden');
        if(currentState !== 'REVEAL' && currentState !== 'VIEWING') ui.reticle.classList.add('hidden');

        // Activate new state
        if (newState === 'IDLE') {
            destroyTargetStar();
            ui.hud.classList.remove('active');
            ui.console.classList.remove('hidden');
            setTimeout(() => ui.console.classList.add('active'), 50);
        }
        else if (newState === 'ANALYZING') {
            ui.analyzing.classList.remove('hidden');
            runAnalysisSequence();
        }
        else if (newState === 'TRAVELING') {
            ui.hud.classList.remove('hidden');
            setTimeout(() => ui.hud.classList.add('active'), 50);
        }
        else if (newState === 'REVEAL' || newState === 'VIEWING') {
            ui.reticle.classList.remove('hidden');
            ui.results.classList.remove('hidden');
            setTimeout(() => {
                ui.reticle.classList.add('active');
                ui.results.classList.add('active');
            }, 50);
            ui.cstat.innerText = 'TARGET LOCKED';
            ui.cdist.innerText = '0.00 LY';
        }
        else if (newState === 'ERROR') {
            ui.error.classList.remove('hidden');
            setTimeout(() => ui.error.classList.add('active'), 50);
        }
    }, 500); // 500ms matches CSS transition
}

// Fake terminal sequence during API call
async function runAnalysisSequence() {
    ui.terminal.innerHTML = '';
    ui.progress.style.width = '0%';
    const msgs = [
        "Synchronizing observational parameters...",
        "Encoding stellar observations...",
        "Transmitting payload to localhost:8000...",
        "Running Machine Learning Classifier..."
    ];
    
    for(let i=0; i<msgs.length; i++) {
        const div = document.createElement('div');
        div.className = 'log-line highlight';
        div.innerText = `> ${msgs[i]}`;
        ui.terminal.appendChild(div);
        ui.progress.style.width = `${(i+1) * 20}%`;
        await new Promise(r => setTimeout(r, 400));
    }
}

function triggerArrivalReveal() {
    switchState('REVEAL');
    // Generate the star exactly when camera arrives
    createTargetStar(predictedTargetType);
    
    // Auto switch to viewing
    setTimeout(() => {
        if(currentState === 'REVEAL') switchState('VIEWING');
    }, 2000);
}

// ==========================================
// API & LOGIC
// ==========================================
ui.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    ui.btnSubmit.disabled = true;
    
    currentStellarData = {
        Temperature: parseFloat(document.getElementById('Temperature').value),
        Intrinsic_Brightness: parseFloat(document.getElementById('Intrinsic_Brightness').value),
        Relative_Radius: parseFloat(document.getElementById('Relative_Radius').value),
        Absolute_Magnitude: parseFloat(document.getElementById('Absolute_Magnitude').value),
        Color: document.getElementById('Color').value,
        Spectral_Class: document.getElementById('Spectral_Class').value
    };

    switchState('ANALYZING');

    try {
        // Enforce a minimum 2-second visual delay for cinematic feel even if API is instant
        const minDelay = new Promise(r => setTimeout(r, 2000));
        
        const apiCall = fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentStellarData)
        });

        const [response] = await Promise.all([apiCall, minDelay]);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const result = await response.json();
        predictedTargetType = result.star_type || result.predicted_type;
        
        if (!predictedTargetType || !STAR_MAP[predictedTargetType]) {
            throw new Error('Invalid stellar signature returned.');
        }

        const targetConfig = STAR_MAP[predictedTargetType];
        
        // Populate results HUD in memory
        document.getElementById('result-type').innerText = predictedTargetType;
        document.getElementById('res-sector').innerText = targetConfig.sector;
        document.getElementById('res-class').innerText = currentStellarData.Spectral_Class;
        document.getElementById('res-temp').innerText = `${currentStellarData.Temperature.toLocaleString()} K`;
        document.getElementById('res-mag').innerText = currentStellarData.Absolute_Magnitude;

        // Finish progress bar
        ui.progress.style.width = '100%';
        const div = document.createElement('div');
        div.className = 'log-line text-cyan';
        div.innerText = `> TARGET PREDICTED: ${predictedTargetType}. CALCULATING ROUTE...`;
        ui.terminal.appendChild(div);

        setTimeout(() => {
            // Setup Camera Navigation
            navState.startPos.copy(camera.position);
            // End position is slightly offset from the star based on its radius
            navState.endPos.set(targetConfig.pos.x, targetConfig.pos.y, targetConfig.pos.z + targetConfig.size * 6 + 10);
            
            navState.startLookAt.copy(navState.currentLookAt);
            navState.endLookAt.copy(targetConfig.pos);
            
            navState.startTime = performance.now();
            navState.active = true;
            
            ui.btnSubmit.disabled = false;
            switchState('TRAVELING');
        }, 1000);

    } catch (err) {
        ui.btnSubmit.disabled = false;
        document.getElementById('error-message').innerText = err.message || 'Network failure. Check FastAPI console.';
        switchState('ERROR');
    }
});

// Reset handlers
document.getElementById('btn-reset').addEventListener('click', () => switchState('IDLE'));
document.getElementById('btn-retry').addEventListener('click', () => switchState('IDLE'));

// Boot
switchState('IDLE');