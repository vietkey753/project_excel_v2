#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Simple test script to check if xlwings works
"""
import sys
import json
import os

def test_xlwings():
    try:
        print("Testing xlwings import...")
        import xlwings as xw
        print("✅ xlwings imported successfully")
        
        print("Testing Excel app creation...")
        app = xw.App(visible=False, add_book=False)
        print("✅ Excel app created successfully")
        
        print("Testing file list...")
        uploads_dir = "uploads"
        if os.path.exists(uploads_dir):
            files = [f for f in os.listdir(uploads_dir) if f.endswith('.xlsx')]
            print(f"✅ Found {len(files)} Excel files in uploads:")
            for f in files[:3]:  # Show first 3 files
                print(f"  - {f}")
        else:
            print("❌ uploads directory not found")
        
        print("Testing Excel app cleanup...")
        app.quit()
        print("✅ Excel app closed successfully")
        
        result = {
            "success": True,
            "message": "xlwings test completed successfully",
            "files_count": len(files) if 'files' in locals() else 0
        }
        
    except Exception as e:
        result = {
            "success": False,
            "error": str(e),
            "message": "xlwings test failed"
        }
        import traceback
        traceback.print_exc()
    
    return result

if __name__ == "__main__":
    print("🧪 Starting xlwings test...")
    result = test_xlwings()
    print("📊 Test result:")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.stdout.flush()
