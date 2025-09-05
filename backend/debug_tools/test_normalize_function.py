#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Test script for normalize_value function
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
    "399892934.0",
    "399892934",
    "123.45",
    "123.450",
    "123.000",
    "Nguyen Van A",
    "  123  ",
    None,
    "",
    "None",
    123.0,
    123,
    123.45
]

print("Testing normalize_value function:")
print("=" * 50)

for test in test_cases:
    result = normalize_value(test)
    print(f"Input: {repr(test):15} -> Output: {repr(result)}")
