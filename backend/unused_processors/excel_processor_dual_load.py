#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Excel processor using dual-load approach to preserve formatting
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

def process_excel_dual_load(source_file, source_sheet, source_compare_col, source_data_col, source_start_row,
                           target_file, target_sheet, target_compare_col, target_data_col, target_start_row):
    """Process Excel using dual-load approach to preserve formatting"""
    try:
        print(f"Loading source file: {source_file}")
        
        # Load source workbook (read-only for performance)
        try:
            source_wb = load_workbook(source_file, read_only=True, data_only=True)
        except Exception as e:
            print(f"Failed to load source file with data_only: {e}")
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
        
        # Load target workbook TWO TIMES:
        # 1. With data_only=True to read formula values
        # 2. Without data_only to preserve formulas when writing
        print(f"Loading target file for reading values: {target_file}")
        try:
            target_wb_read = load_workbook(target_file, keep_links=False, data_only=True)
        except Exception as e:
            print(f"Failed to load target file for reading: {e}")
            target_wb_read = load_workbook(target_file, data_only=True)
        
        target_ws_read = target_wb_read[target_sheet]
        
        # Convert column letters to indices for target
        target_compare_idx = column_index_from_string(target_compare_col)
        target_data_idx = column_index_from_string(target_data_col)
        
        print(f"Reading target compare values from column {target_compare_col}({target_compare_idx})")
        
        # First pass: read target compare values and find matches
        updates_to_make = []
        matched_count = 0
        max_target_row = min(target_ws_read.max_row, target_start_row + max_rows - 1)
        
        for row_num in range(target_start_row, max_target_row + 1):
            try:
                compare_cell = target_ws_read.cell(row=row_num, column=target_compare_idx)
                data_cell = target_ws_read.cell(row=row_num, column=target_data_idx)
                
                if compare_cell.value is not None:
                    compare_val = str(compare_cell.value).strip()
                    
                    if compare_val in source_map:
                        matched_count += 1
                        new_data = source_map[compare_val]
                        current_data = str(data_cell.value).strip() if data_cell.value is not None else ""
                        
                        # Only update if cell is empty or different
                        if not current_data or current_data == "None" or current_data != new_data:
                            updates_to_make.append({
                                'row': row_num,
                                'col': target_data_idx,
                                'value': new_data,
                                'compare_val': compare_val
                            })
            except Exception as e:
                print(f"Error reading row {row_num}: {e}")
                continue
        
        target_wb_read.close()
        print(f"Found {matched_count} matches, {len(updates_to_make)} updates needed")
        
        if len(updates_to_make) == 0:
            return {
                "success": True,
                "matched_count": matched_count,
                "inserted_count": 0,
                "message": "No updates needed - all data already exists"
            }
        
        # Second pass: load target workbook for writing (preserving formulas)
        print(f"Loading target file for writing: {target_file}")
        try:
            target_wb_write = load_workbook(target_file, keep_vba=True, keep_links=False)
        except Exception as e:
            print(f"Failed to load target file for writing with keep_vba: {e}")
            try:
                target_wb_write = load_workbook(target_file, keep_links=False)
            except Exception as e2:
                print(f"Failed to load target file for writing: {e2}")
                target_wb_write = load_workbook(target_file)
        
        target_ws_write = target_wb_write[target_sheet]
        
        # Apply updates
        inserted_count = 0
        for update in updates_to_make:
            try:
                target_ws_write.cell(row=update['row'], column=update['col']).value = update['value']
                inserted_count += 1
                print(f"Row {update['row']}: Updated {update['compare_val']} -> {update['value']}")
            except Exception as e:
                print(f"Error updating row {update['row']}: {e}")
                continue
        
        print(f"Processing completed: {matched_count} matches, {inserted_count} updates")
        
        # Generate output filename with timestamp
        timestamp = int(time.time())
        base_name = os.path.splitext(target_file)[0]
        output_file = f"{base_name}_updated_{timestamp}.xlsx"
        
        # Save the workbook with preserved formatting
        print(f"Saving updated file: {output_file}")
        target_wb_write.save(output_file)
        target_wb_write.close()
        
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
        print(f"Error in process_excel_dual_load: {e}")
        import traceback
        traceback.print_exc()
        
        error_result = {
            "success": False,
            "error": str(e),
            "message": "Error processing Excel files with dual load approach"
        }
        print(json.dumps(error_result))
        return error_result

def main():
    parser = argparse.ArgumentParser(description='Dual Load OpenPyXL Excel Data Processor')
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
    
    process_excel_dual_load(
        args.source_file, args.source_sheet, args.source_compare_col, 
        args.source_data_col, args.source_start_row,
        args.target_file, args.target_sheet, args.target_compare_col,
        args.target_data_col, args.target_start_row
    )

if __name__ == "__main__":
    main()
