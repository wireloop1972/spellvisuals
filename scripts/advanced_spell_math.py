#!/usr/bin/env python3
"""
Advanced Spell Mathematics Calculator

This script provides precise mathematical calculations for spell effects,
particle trajectories, and geometric patterns used in the spell animation system.
"""

import json
import math
import numpy as np
from typing import List, Dict, Tuple, Any

def calculate_cone_vertices(range_units: float, angle_degrees: float = 60, segments: int = 32) -> Dict[str, Any]:
    """
    Calculate precise cone vertices for spell effects like Burning Hands.
    
    Args:
        range_units: Range of the cone in world units
        angle_degrees: Cone angle in degrees (default 60)
        segments: Number of segments for smooth cone outline
    
    Returns:
        Dictionary with cone vertices and mathematical properties
    """
    angle_radians = math.radians(angle_degrees)
    half_angle = angle_radians / 2
    
    # Calculate cone dimensions
    end_radius = range_units * math.tan(half_angle)
    
    # Generate vertices for cone outline
    vertices = []
    for i in range(segments + 1):
        t = i / segments
        angle = -half_angle + (angle_radians * t)
        
        x = range_units * math.tan(angle)
        z = range_units
        vertices.append([x, 0, z])
    
    # Add origin point
    vertices.insert(0, [0, 0, 0])
    
    return {
        "vertices": vertices,
        "range_units": range_units,
        "angle_degrees": angle_degrees,
        "end_radius": end_radius,
        "segments": segments,
        "area": (math.pi * end_radius**2 * range_units) / 3  # Cone volume approximation
    }

def calculate_sphere_distribution(radius: float, particle_count: int) -> Dict[str, Any]:
    """
    Calculate uniform sphere distribution for explosion effects.
    
    Args:
        radius: Sphere radius in world units
        particle_count: Number of particles to distribute
    
    Returns:
        Dictionary with particle positions and velocities
    """
    positions = []
    velocities = []
    
    # Use Fibonacci sphere for uniform distribution
    golden_ratio = (1 + math.sqrt(5)) / 2
    
    for i in range(particle_count):
        # Fibonacci sphere algorithm
        theta = 2 * math.pi * i / golden_ratio
        phi = math.acos(1 - 2 * (i + 0.5) / particle_count)
        
        # Convert to Cartesian coordinates
        x = radius * math.sin(phi) * math.cos(theta)
        y = radius * math.cos(phi)
        z = radius * math.sin(phi) * math.sin(theta)
        
        positions.append([x, y, z])
        
        # Velocity pointing outward from center
        length = math.sqrt(x*x + y*y + z*z)
        if length > 0:
            velocities.append([x/length, y/length, z/length])
        else:
            velocities.append([0, 1, 0])
    
    return {
        "positions": positions,
        "velocities": velocities,
        "radius": radius,
        "particle_count": particle_count,
        "distribution": "fibonacci_sphere"
    }

def calculate_projectile_trajectory(start: Tuple[float, float, float], 
                                  end: Tuple[float, float, float], 
                                  speed: float, 
                                  gravity: float = -9.8) -> Dict[str, Any]:
    """
    Calculate realistic projectile trajectory with physics.
    
    Args:
        start: Starting position (x, y, z)
        end: Target position (x, y, z)
        speed: Initial speed
        gravity: Gravity acceleration (default -9.8)
    
    Returns:
        Dictionary with trajectory points and timing
    """
    dx = end[0] - start[0]
    dy = end[1] - start[1]
    dz = end[2] - start[2]
    
    horizontal_distance = math.sqrt(dx*dx + dz*dz)
    
    # Calculate launch angle for projectile motion
    # Using simplified physics for game purposes
    if horizontal_distance == 0:
        launch_angle = math.pi / 2 if dy > 0 else -math.pi / 2
    else:
        # Calculate angle to reach target
        discriminant = speed**4 - gravity * (gravity * horizontal_distance**2 + 2 * dy * speed**2)
        
        if discriminant >= 0:
            launch_angle = math.atan((speed**2 + math.sqrt(discriminant)) / (gravity * horizontal_distance))
        else:
            # Fallback to 45 degree angle
            launch_angle = math.pi / 4
    
    # Calculate flight time
    v_vertical = speed * math.sin(launch_angle)
    flight_time = (2 * v_vertical) / abs(gravity) if gravity != 0 else horizontal_distance / speed
    
    # Generate trajectory points
    trajectory_points = []
    time_steps = 60  # 60 points for smooth trajectory
    
    for i in range(time_steps + 1):
        t = (i / time_steps) * flight_time
        
        # Position at time t
        x = start[0] + (dx / horizontal_distance) * speed * math.cos(launch_angle) * t
        y = start[1] + speed * math.sin(launch_angle) * t + 0.5 * gravity * t**2
        z = start[2] + (dz / horizontal_distance) * speed * math.cos(launch_angle) * t
        
        trajectory_points.append([x, y, z])
    
    return {
        "trajectory_points": trajectory_points,
        "flight_time": flight_time,
        "launch_angle_degrees": math.degrees(launch_angle),
        "max_height": start[1] + (v_vertical**2) / (2 * abs(gravity)),
        "time_steps": time_steps
    }

def calculate_particle_physics(element_type: str, particle_count: int) -> Dict[str, Any]:
    """
    Calculate element-specific particle physics parameters.
    
    Args:
        element_type: Type of magical element ('fire', 'ice', 'lightning', 'acid', 'force')
        particle_count: Number of particles to calculate for
    
    Returns:
        Dictionary with physics parameters for each particle
    """
    particles = []
    
    # Element-specific physics parameters
    element_params = {
        'fire': {
            'base_velocity': 8.0,
            'velocity_variance': 3.0,
            'gravity_modifier': -0.5,  # Fire rises
            'turbulence': 0.8,
            'lifetime_base': 2.5,
            'lifetime_variance': 1.0
        },
        'ice': {
            'base_velocity': 6.0,
            'velocity_variance': 2.0,
            'gravity_modifier': 1.5,  # Ice falls faster
            'turbulence': 0.3,
            'lifetime_base': 3.0,
            'lifetime_variance': 0.5
        },
        'lightning': {
            'base_velocity': 15.0,
            'velocity_variance': 5.0,
            'gravity_modifier': 0.1,  # Almost no gravity
            'turbulence': 2.0,
            'lifetime_base': 0.8,
            'lifetime_variance': 0.3
        },
        'acid': {
            'base_velocity': 5.0,
            'velocity_variance': 2.5,
            'gravity_modifier': 1.2,
            'turbulence': 1.5,  # Bubbling effect
            'lifetime_base': 4.0,
            'lifetime_variance': 1.5
        },
        'force': {
            'base_velocity': 10.0,
            'velocity_variance': 4.0,
            'gravity_modifier': 0.8,
            'turbulence': 0.6,
            'lifetime_base': 2.0,
            'lifetime_variance': 0.8
        }
    }
    
    params = element_params.get(element_type, element_params['force'])
    
    for i in range(particle_count):
        # Random variations for each particle
        velocity_magnitude = params['base_velocity'] + (np.random.random() - 0.5) * params['velocity_variance']
        lifetime = params['lifetime_base'] + (np.random.random() - 0.5) * params['lifetime_variance']
        
        particles.append({
            'velocity_magnitude': velocity_magnitude,
            'gravity_modifier': params['gravity_modifier'],
            'turbulence': params['turbulence'],
            'lifetime': max(0.5, lifetime),  # Minimum lifetime
            'size_multiplier': 0.5 + np.random.random() * 0.5
        })
    
    return {
        'element_type': element_type,
        'particles': particles,
        'base_params': params
    }

def calculate_spell_ranges(spell_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Calculate precise spell ranges and areas of effect.
    
    Args:
        spell_data: Dictionary containing spell metadata
    
    Returns:
        Dictionary with calculated ranges and areas
    """
    results = {}
    
    for spell_name, spell_info in spell_data.items():
        range_feet = spell_info.get('rangeFeet', 30)
        range_units = range_feet / 5  # Convert feet to world units
        
        aoe_feet = spell_info.get('aoeSizeFeet', 0)
        aoe_units = aoe_feet / 5
        
        targeting_type = spell_info.get('targetingType', 'single')
        
        spell_calculations = {
            'range_feet': range_feet,
            'range_units': range_units,
            'aoe_feet': aoe_feet,
            'aoe_units': aoe_units,
            'targeting_type': targeting_type
        }
        
        # Calculate area/volume based on targeting type
        if targeting_type == 'sphere':
            spell_calculations['area_coverage'] = math.pi * (aoe_units ** 2)  # Circle area
            spell_calculations['volume_coverage'] = (4/3) * math.pi * (aoe_units ** 3)  # Sphere volume
        elif targeting_type == 'cone':
            cone_data = calculate_cone_vertices(aoe_units)
            spell_calculations['area_coverage'] = cone_data['area']
            spell_calculations['cone_vertices'] = cone_data['vertices']
        elif targeting_type == 'line':
            line_width = 1.0  # 5 feet = 1 unit
            spell_calculations['area_coverage'] = range_units * line_width
        
        results[spell_name] = spell_calculations
    
    return results

def main():
    """Main function to calculate and export spell mathematics."""
    print("🧮 Calculating Advanced Spell Mathematics...")
    
    # Sample spell data (this would come from your spell metadata)
    spell_data = {
        'Fire Bolt': {
            'rangeFeet': 120,
            'targetingType': 'single',
            'damageType': 'fire'
        },
        'Burning Hands': {
            'rangeFeet': 0,
            'aoeSizeFeet': 15,
            'targetingType': 'cone',
            'damageType': 'fire'
        },
        'Cone of Cold': {
            'rangeFeet': 0,
            'aoeSizeFeet': 60,
            'targetingType': 'cone',
            'damageType': 'cold'
        },
        'Acid Splash': {
            'rangeFeet': 60,
            'aoeSizeFeet': 5,
            'targetingType': 'sphere',
            'damageType': 'acid'
        },
        'Lightning Bolt': {
            'rangeFeet': 100,
            'aoeSizeFeet': 100,
            'targetingType': 'line',
            'damageType': 'lightning'
        }
    }
    
    # Calculate comprehensive spell mathematics
    calculations = {
        'spell_ranges': calculate_spell_ranges(spell_data),
        'cone_geometries': {
            'burning_hands': calculate_cone_vertices(3.0, 60),  # 15 feet = 3 units
            'cone_of_cold': calculate_cone_vertices(12.0, 60)   # 60 feet = 12 units
        },
        'sphere_distributions': {
            'acid_splash': calculate_sphere_distribution(1.0, 100),  # 5 feet = 1 unit
            'fireball': calculate_sphere_distribution(4.0, 200)      # 20 feet = 4 units
        },
        'particle_physics': {
            'fire': calculate_particle_physics('fire', 200),
            'ice': calculate_particle_physics('ice', 200),
            'lightning': calculate_particle_physics('lightning', 150),
            'acid': calculate_particle_physics('acid', 180),
            'force': calculate_particle_physics('force', 160)
        },
        'projectile_examples': {
            'fire_bolt_trajectory': calculate_projectile_trajectory(
                (0, 1, 0), (10, 1, 5), 20.0
            )
        }
    }
    
    # Export to JSON file
    output_file = 'scripts/advanced_spell_calculations.json'
    with open(output_file, 'w') as f:
        json.dump(calculations, f, indent=2)
    
    print(f"✅ Advanced spell calculations exported to {output_file}")
    print(f"📊 Calculated data for {len(spell_data)} spells")
    print(f"🎯 Generated {sum(len(calcs['particles']) for calcs in calculations['particle_physics'].values())} particle physics parameters")
    
    return calculations

if __name__ == "__main__":
    main()

