#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Test normalize function
"""

def normalize_value(value):
    """Normalize value for accurate comparison"""
    if value is None:
        return ""
    
    # Convert to string and strip whitespace
    str_val = str(value).strip()
    
    if not str_val or str_val == "None":
        return ""
    
    # Try to handle numeric values
    try:
        # Check if it's a float that represents an integer
        if '.' in str_val:
            float_val = float(str_val)
            # If it's a whole number (like 399892934.0), convert to int
            if float_val.is_integer():
                return str(int(float_val))
            else:
                # Keep as float but remove unnecessary trailing zeros
                return str(float_val).rstrip('0').rstrip('.')
        else:
            # Try to convert to int to ensure it's a valid number
            int(str_val)
            return str_val
    except (ValueError, TypeError):
        # Not a number, return as string
        pass
    
    return str_val

# Test cases
test_cases = [
    "399892934",
    "399892934.0", 
    "399892934.00",
    399892934,
    399892934.0,
    399892934.00,
    "123.45",
    123.45,
    "abc123",
    "  399892934.0  ",
    None,
    "None",
    "",
    "0123456789",
    "0123456789.0"
]

print("Testing normalize_value function:")
print("=" * 50)

for test_val in test_cases:
    result = normalize_value(test_val)
    print(f"Input: {repr(test_val):20} -> Output: {repr(result)}")

print("\n" + "=" * 50)
print("Testing comparison logic:")

# Test comparison scenarios
source_val = "399892934.0"  # From source file
target_val = "399892934"    # From target file

norm_source = normalize_value(source_val)
norm_target = normalize_value(target_val)

print(f"Source: {repr(source_val)} -> {repr(norm_source)}")
print(f"Target: {repr(target_val)} -> {repr(norm_target)}")
print(f"Match: {norm_source == norm_target}")
