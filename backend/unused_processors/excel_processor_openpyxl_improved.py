#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Excel processor using openpyxl with improved error handling and format preservation
"""
import sys
import json
import argparse
import time
import os
from openpyxl import load_workbook
from openpyxl.utils import column_index_from_string

# Configure encoding for Windows console
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def process_excel_with_openpyxl(source_file, source_sheet, source_compare_col, source_data_col, source_start_row,
                                target_file, target_sheet, target_compare_col, target_data_col, target_start_row):
    """Process Excel using openpyxl with format preservation"""
    try:
        print(f"Loading source file: {source_file}")
        
        # Load source workbook (read-only for performance)
        try:
            source_wb = load_workbook(source_file, read_only=True, data_only=True)
        except Exception as e:
            print(f"Failed to load source file: {e}")
            # Try without data_only
            source_wb = load_workbook(source_file, read_only=True)
        
        source_ws = source_wb[source_sheet]
        
        # Convert column letters to indices
        source_compare_idx = column_index_from_string(source_compare_col)
        source_data_idx = column_index_from_string(source_data_col)
        
        print(f"Reading source data from columns {source_compare_col}({source_compare_idx}) and {source_data_col}({source_data_idx})")
        
        # Read source data and create mapping (limit to 5000 rows for safety)
        source_map = {}
        row_count = 0
        max_rows = 5000
        
        for row in source_ws.iter_rows(min_row=source_start_row, max_row=source_start_row + max_rows - 1):
            if len(row) >= max(source_compare_idx, source_data_idx):
                compare_cell = row[source_compare_idx - 1]
                data_cell = row[source_data_idx - 1]
                
                if compare_cell.value is not None and data_cell.value is not None:
                    compare_val = str(compare_cell.value).strip()
                    data_val = str(data_cell.value).strip()
                    
                    if compare_val and data_val and compare_val != "None" and data_val != "None":
                        source_map[compare_val] = data_val
                        row_count += 1
        
        source_wb.close()
        print(f"Found {len(source_map)} source mappings from {row_count} rows")
        
        if len(source_map) == 0:
            return {
                "success": False,
                "error": "No valid source data found",
                "message": "No valid source data found"
            }
        
        # Load target workbook (NOT read-only to enable writing)
        print(f"Loading target file: {target_file}")
        try:
            target_wb = load_workbook(target_file, keep_vba=True, keep_links=False, data_only=True)
        except Exception as e:
            print(f"Failed to load target file with keep_vba and data_only: {e}")
            try:
                # Try without keep_vba but with data_only
                target_wb = load_workbook(target_file, keep_links=False, data_only=True)
            except Exception as e2:
                print(f"Failed to load target file with data_only: {e2}")
                # Last resort - try basic load
                target_wb = load_workbook(target_file)
        
        target_ws = target_wb[target_sheet]
        
        # Convert column letters to indices for target
        target_compare_idx = column_index_from_string(target_compare_col)
        target_data_idx = column_index_from_string(target_data_col)
        
        print(f"Processing target data in columns {target_compare_col}({target_compare_idx}) and {target_data_col}({target_data_idx})")
        
        # Process target data and update matches
        matched_count = 0
        inserted_count = 0
        
        # Get the maximum row to avoid infinite loops
        max_target_row = min(target_ws.max_row, target_start_row + max_rows - 1)
        
        for row_num in range(target_start_row, max_target_row + 1):
            try:
                compare_cell = target_ws.cell(row=row_num, column=target_compare_idx)
                data_cell = target_ws.cell(row=row_num, column=target_data_idx)
                
                if compare_cell.value is not None:
                    compare_val = str(compare_cell.value).strip()
                    
                    if compare_val in source_map:
                        matched_count += 1
                        new_data = source_map[compare_val]
                        current_data = str(data_cell.value).strip() if data_cell.value is not None else ""
                        
                        # Only update if cell is empty or different
                        if not current_data or current_data == "None" or current_data != new_data:
                            data_cell.value = new_data
                            inserted_count += 1
                            print(f"Row {row_num}: Updated {compare_val} -> {new_data}")
            except Exception as e:
                print(f"Error processing row {row_num}: {e}")
                continue
        
        print(f"Processing completed: {matched_count} matches, {inserted_count} updates")
        
        if inserted_count == 0:
            target_wb.close()
            return {
                "success": True,
                "matched_count": matched_count,
                "inserted_count": 0,
                "message": "No updates needed - all data already exists"
            }
        
        # Generate output filename with timestamp
        timestamp = int(time.time())
        base_name = os.path.splitext(target_file)[0]
        output_file = f"{base_name}_updated_{timestamp}.xlsx"
        
        # Save the workbook with preserved formatting
        print(f"Saving updated file: {output_file}")
        target_wb.save(output_file)
        target_wb.close()
        
        # Return results
        result = {
            "success": True,
            "matched_count": matched_count,
            "inserted_count": inserted_count,
            "output_file": os.path.basename(output_file),
            "message": f"Successfully processed {matched_count} matches with {inserted_count} updates"
        }
        
        print(json.dumps(result, ensure_ascii=False))
        return result
        
    except Exception as e:
        print(f"Error in process_excel_with_openpyxl: {e}")
        import traceback
        traceback.print_exc()
        
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error processing Excel files with openpyxl"
        }
        print(json.dumps(error_result))
        return error_result

def main():
    parser = argparse.ArgumentParser(description='Improved OpenPyXL Excel Data Processor')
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
    
    process_excel_with_openpyxl(
        args.source_file, args.source_sheet, args.source_compare_col, 
        args.source_data_col, args.source_start_row,
        args.target_file, args.target_sheet, args.target_compare_col,
        args.target_data_col, args.target_start_row
    )

if __name__ == "__main__":
    main()
