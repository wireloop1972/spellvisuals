#!/usr/bin/env python3
"""
Spell Effects Calculator
Calculates particle counts, positions, velocities, and shader parameters for spell effects
"""

import math
import json
import numpy as np
from typing import Dict, List, Tuple, Any

class SpellEffectsCalculator:
    """Calculate optimized parameters for spell visual effects"""
    
    def __init__(self):
        self.GRID_UNITS_TO_FEET = 5
        self.PARTICLE_BUDGET = {
            'low': 50,
            'medium': 150,
            'high': 300,
            'ultra': 500
        }
    
    def calculate_fire_bolt_effect(self, 
                                 start_pos: Tuple[float, float, float],
                                 end_pos: Tuple[float, float, float],
                                 quality: str = 'medium') -> Dict[str, Any]:
        """Calculate Fire Bolt projectile effect parameters"""
        
        # Calculate trajectory
        direction = np.array(end_pos) - np.array(start_pos)
        distance = np.linalg.norm(direction)
        normalized_dir = direction / distance if distance > 0 else np.array([0, 0, 1])
        
        # Particle parameters
        particle_count = self.PARTICLE_BUDGET[quality] // 3  # Conservative for projectile
        
        # Trail particles along path
        trail_positions = []
        for i in range(particle_count):
            t = i / (particle_count - 1) if particle_count > 1 else 0
            pos = np.array(start_pos) + t * direction
            # Add slight randomness for natural look
            offset = np.random.normal(0, 0.1, 3)
            trail_positions.append((pos + offset).tolist())
        
        # Velocity calculations
        base_velocity = normalized_dir * 15.0  # Units per second
        velocity_variance = 2.0
        
        return {
            'type': 'projectile',
            'element': 'fire',
            'particle_count': particle_count,
            'trail_positions': trail_positions,
            'base_velocity': base_velocity.tolist(),
            'velocity_variance': velocity_variance,
            'lifetime': distance / 15.0,  # Time to reach target
            'colors': ['#ff6b35', '#ff4500', '#ffa500'],
            'size_range': [0.05, 0.15],
            'emission_rate': particle_count / 0.5,  # Emit over 0.5 seconds
            'shader_params': {
                'heat_distortion': 0.3,
                'glow_intensity': 1.2,
                'flicker_speed': 8.0
            }
        }
    
    def calculate_burning_hands_effect(self,
                                     caster_pos: Tuple[float, float, float],
                                     direction: Tuple[float, float, float],
                                     quality: str = 'medium') -> Dict[str, Any]:
        """Calculate Burning Hands cone effect parameters"""
        
        # Cone parameters (from previous calculations)
        range_units = 3.0  # 15 feet / 5
        cone_angle_rad = math.radians(60)
        half_angle = cone_angle_rad / 2
        
        particle_count = self.PARTICLE_BUDGET[quality]
        
        # Generate cone particle positions
        cone_positions = []
        velocities = []
        
        for i in range(particle_count):
            # Random position within cone
            distance = np.random.uniform(0.5, range_units)
            angle = np.random.uniform(-half_angle, half_angle)
            height = np.random.uniform(0, 0.5)  # Slight height variation
            
            # Calculate position in cone
            x = distance * math.sin(angle)
            z = distance * math.cos(angle)
            y = height
            
            # Rotate based on direction
            dir_normalized = np.array(direction) / np.linalg.norm(direction)
            # Simple rotation around Y axis
            rotation_angle = math.atan2(dir_normalized[0], dir_normalized[2])
            
            rotated_x = x * math.cos(rotation_angle) - z * math.sin(rotation_angle)
            rotated_z = x * math.sin(rotation_angle) + z * math.cos(rotation_angle)
            
            final_pos = np.array(caster_pos) + np.array([rotated_x, y, rotated_z])
            cone_positions.append(final_pos.tolist())
            
            # Velocity outward from caster
            velocity_dir = (final_pos - np.array(caster_pos))
            velocity_dir[1] += 0.5  # Slight upward component
            velocity_dir = velocity_dir / np.linalg.norm(velocity_dir)
            velocity = velocity_dir * np.random.uniform(3.0, 8.0)
            velocities.append(velocity.tolist())
        
        return {
            'type': 'cone_aoe',
            'element': 'fire',
            'particle_count': particle_count,
            'positions': cone_positions,
            'velocities': velocities,
            'lifetime': 2.0,
            'colors': ['#ff6b35', '#ff4500', '#ffa500', '#ff8c00'],
            'size_range': [0.08, 0.25],
            'emission_duration': 0.8,
            'shader_params': {
                'heat_distortion': 0.5,
                'glow_intensity': 1.5,
                'turbulence': 0.4,
                'upward_force': 2.0
            }
        }
    
    def calculate_caster_aura_effect(self,
                                   caster_pos: Tuple[float, float, float],
                                   spell_element: str,
                                   cast_duration: float = 1.5,
                                   quality: str = 'medium') -> Dict[str, Any]:
        """Calculate caster aura effect during spell casting"""
        
        particle_count = self.PARTICLE_BUDGET[quality] // 2  # Share budget with main effect
        
        # Ring positions around caster
        ring_positions = []
        ring_velocities = []
        
        for i in range(particle_count):
            # Create expanding rings at different heights
            ring_radius = np.random.uniform(0.3, 1.2)
            angle = (i / particle_count) * 2 * math.pi + np.random.uniform(-0.2, 0.2)
            height = np.random.uniform(0, 1.5)
            
            x = caster_pos[0] + ring_radius * math.cos(angle)
            z = caster_pos[2] + ring_radius * math.sin(angle)
            y = caster_pos[1] + height
            
            ring_positions.append([x, y, z])
            
            # Gentle upward spiral velocity
            vel_x = -math.sin(angle) * 0.5  # Tangential
            vel_z = math.cos(angle) * 0.5
            vel_y = np.random.uniform(0.2, 0.8)  # Upward
            
            ring_velocities.append([vel_x, vel_y, vel_z])
        
        # Element-specific colors and parameters
        element_configs = {
            'fire': {
                'colors': ['#ff6b35', '#ff4500', '#ffa500'],
                'glow_intensity': 1.0,
                'flicker_speed': 6.0
            },
            'ice': {
                'colors': ['#3b82f6', '#60a5fa', '#93c5fd'],
                'glow_intensity': 0.8,
                'crystalline_effect': 0.6
            },
            'lightning': {
                'colors': ['#eab308', '#fbbf24', '#ffffff'],
                'glow_intensity': 1.5,
                'electric_arc': 0.8
            },
            'acid': {
                'colors': ['#10b981', '#34d399', '#6ee7b7'],
                'glow_intensity': 0.9,
                'bubble_effect': 0.5
            }
        }
        
        config = element_configs.get(spell_element, element_configs['fire'])
        
        return {
            'type': 'caster_aura',
            'element': spell_element,
            'particle_count': particle_count,
            'positions': ring_positions,
            'velocities': ring_velocities,
            'lifetime': cast_duration,
            'colors': config['colors'],
            'size_range': [0.03, 0.12],
            'emission_duration': cast_duration * 0.3,  # Front-loaded emission
            'shader_params': {
                'glow_intensity': config['glow_intensity'],
                'rotation_speed': 2.0,
                'expansion_rate': 0.5,
                **{k: v for k, v in config.items() if k not in ['colors', 'glow_intensity']}
            }
        }
    
    def calculate_damage_text_animation(self,
                                      damage_amount: int,
                                      world_position: Tuple[float, float, float],
                                      damage_type: str = 'damage') -> Dict[str, Any]:
        """Calculate floating damage text animation parameters"""
        
        # Animation curve calculations
        duration = 2.0
        peak_height = 1.5
        fade_start = 0.7  # Start fading at 70% of animation
        
        # Bezier curve for smooth upward motion
        control_points = [
            [0, 0],  # Start
            [0.3, 0.8],  # Fast initial rise
            [0.7, 1.0],  # Peak
            [1.0, 0.6]   # Settle
        ]
        
        # Color based on damage type
        color_configs = {
            'damage': '#ff4444',
            'heal': '#44ff44',
            'save_success': '#ffff44',
            'save_failure': '#ff8844',
            'critical': '#ff0000',
            'miss': '#888888'
        }
        
        # Scale based on damage amount
        base_scale = 0.5
        scale_multiplier = min(1.0 + (damage_amount / 50.0), 2.0)  # Cap at 2x
        
        return {
            'text': str(damage_amount),
            'world_position': list(world_position),
            'duration': duration,
            'peak_height': peak_height,
            'control_points': control_points,
            'color': color_configs.get(damage_type, color_configs['damage']),
            'scale': base_scale * scale_multiplier,
            'fade_start': fade_start,
            'animation_curve': 'ease_out_cubic'
        }

def main():
    """Generate spell effect configurations for common scenarios"""
    calculator = SpellEffectsCalculator()
    
    # Test scenarios
    scenarios = {
        'fire_bolt_close': {
            'spell': 'fire_bolt',
            'start': [0, 0.5, 0],
            'end': [2, 0.5, -1],
            'quality': 'medium'
        },
        'burning_hands_northeast': {
            'spell': 'burning_hands',
            'caster': [0, 0.5, 0],
            'direction': [1, 0, -0.5],
            'quality': 'high'
        },
        'fire_caster_aura': {
            'spell': 'caster_aura',
            'position': [0, 0.5, 0],
            'element': 'fire',
            'duration': 1.5,
            'quality': 'medium'
        }
    }
    
    results = {}
    
    print("=== SPELL EFFECTS CALCULATIONS ===")
    
    for scenario_name, params in scenarios.items():
        print(f"\nCalculating {scenario_name}...")
        
        if params['spell'] == 'fire_bolt':
            result = calculator.calculate_fire_bolt_effect(
                params['start'], params['end'], params['quality']
            )
        elif params['spell'] == 'burning_hands':
            result = calculator.calculate_burning_hands_effect(
                params['caster'], params['direction'], params['quality']
            )
        elif params['spell'] == 'caster_aura':
            result = calculator.calculate_caster_aura_effect(
                params['position'], params['element'], 
                params['duration'], params['quality']
            )
        
        results[scenario_name] = result
        print(f"  Particles: {result['particle_count']}")
        print(f"  Duration: {result['lifetime']:.2f}s")
        print(f"  Colors: {result['colors']}")
    
    # Save results
    with open('spell_effects_data.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    print(f"\n=== SAVED TO spell_effects_data.json ===")
    print("Use this data in your Three.js application for optimized spell effects!")

if __name__ == "__main__":
    main()
