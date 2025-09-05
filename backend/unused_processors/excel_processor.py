#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Excel processor using openpyxl for better format preservation
"""
import sys
import json
import argparse
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter, column_index_from_string
import os
from datetime import datetime

# Configure encoding for Windows console
if sys.platform == "win32":
    import io
    # Force UTF-8 output
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def process_excel_data(source_file, source_sheet, source_compare_col, source_data_col, source_start_row,
                      target_file, target_sheet, target_compare_col, target_data_col, target_start_row):
    """Process Excel data transfer with format preservation"""
    
    try:
        # Create output filename
        timestamp = int(datetime.now().timestamp())
        base_name = os.path.splitext(os.path.basename(target_file))[0]
        ext = os.path.splitext(target_file)[1]
        output_file = os.path.join(os.path.dirname(target_file), f"{base_name}_updated_{timestamp}{ext}")
        
        # Load source workbook (read-only)
        print(f"Loading source file: {source_file}")
        source_wb = load_workbook(source_file, read_only=True)
        source_ws = source_wb[source_sheet]
        
        # Load target workbook and copy to output
        print(f"Loading target file: {target_file}")
        target_wb = load_workbook(target_file)
        target_ws = target_wb[target_sheet]
        
        # Convert column letters to indices
        source_compare_idx = column_index_from_string(source_compare_col)
        source_data_idx = column_index_from_string(source_data_col)
        target_compare_idx = column_index_from_string(target_compare_col)
        target_data_idx = column_index_from_string(target_data_col)
        
        # Build source data map
        source_data_map = {}
        print("Building source data map...")
        
        # Limit to 5000 rows for performance
        max_rows = 5000
        max_source_row = min(source_ws.max_row, source_start_row + max_rows - 1)
        
        for row in range(source_start_row, max_source_row + 1):
            compare_cell = source_ws.cell(row, source_compare_idx)
            data_cell = source_ws.cell(row, source_data_idx)
            
            if compare_cell.value is None:
                break
                
            compare_value = str(compare_cell.value).strip()
            data_value = str(data_cell.value).strip() if data_cell.value is not None else ""
            
            if compare_value and data_value and data_value != "None":
                source_data_map[compare_value] = data_value
                print(f"Source: {compare_value} -> {data_value} (row {row})")
        
        # Process target data
        matched_count = 0
        inserted_count = 0
        print("Processing target data...")
        
        # Limit to 5000 rows for performance  
        max_target_row = min(target_ws.max_row, target_start_row + max_rows - 1)
        
        for row in range(target_start_row, max_target_row + 1):
            compare_cell = target_ws.cell(row, target_compare_idx)
            data_cell = target_ws.cell(row, target_data_idx)
            
            if compare_cell.value is None:
                break
                
            compare_value = str(compare_cell.value).strip()
            
            if compare_value in source_data_map:
                matched_count += 1
                new_data = source_data_map[compare_value]
                
                # Check if cell is empty or has different data
                current_data = str(data_cell.value).strip() if data_cell.value is not None else ""
                
                if current_data == "" or current_data != new_data or current_data == "None":
                    # Update cell value while preserving format
                    data_cell.value = new_data
                    inserted_count += 1
            # Safe print for debug (avoid encoding issues)
            try:
                print(f"Updated row {row}: {compare_value} -> {new_data}")
            except UnicodeEncodeError:
                print(f"Updated row {row}: [Unicode data] -> [Unicode data]")
        
        # Save the result
        print(f"Saving to: {output_file}")
        target_wb.save(output_file)
        
        # Close workbooks
        source_wb.close()
        target_wb.close()
        
        # Return results
        result = {
            "success": True,
            "matched_count": matched_count,
            "inserted_count": inserted_count,
            "output_file": os.path.basename(output_file),
            "message": f"Successfully processed {matched_count} matches with {inserted_count} updates"
        }
        
        # Safe output of JSON result
        try:
            print(json.dumps(result, ensure_ascii=False))
        except UnicodeEncodeError:
            # Fallback to ASCII-safe output
            result_safe = {
                "success": result["success"],
                "matched_count": result["matched_count"], 
                "inserted_count": result["inserted_count"],
                "output_file": result["output_file"],
                "message": "Successfully processed data"
            }
            print(json.dumps(result_safe))
        return result
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": str(e).encode('ascii', 'ignore').decode('ascii'),
            "message": "Error processing Excel files"
        }
        try:
            print(json.dumps(error_result, ensure_ascii=False))
        except UnicodeEncodeError:
            print(json.dumps(error_result))
        return error_result

def main():
    parser = argparse.ArgumentParser(description='Excel Data Processor')
    parser.add_argument('--source-file', required=True)
    parser.add_argument('--source-sheet', required=True)
    parser.add_argument('--source-compare-col', required=True)
    parser.add_argument('--source-data-col', required=True)
    parser.add_argument('--source-start-row', type=int, required=True)
    parser.add_argument('--target-file', required=True)
    parser.add_argument('--target-sheet', required=True)
    parser.add_argument('--target-compare-col', required=True)
    parser.add_argument('--target-data-col', required=True)
    parser.add_argument('--target-start-row', type=int, required=True)
    
    args = parser.parse_args()
    
    process_excel_data(
        args.source_file, args.source_sheet, args.source_compare_col, 
        args.source_data_col, args.source_start_row,
        args.target_file, args.target_sheet, args.target_compare_col,
        args.target_data_col, args.target_start_row
    )

if __name__ == "__main__":
    main()
