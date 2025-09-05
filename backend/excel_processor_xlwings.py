#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Excel processor using xlwings for perfec        # Read source data and create mapping (optimized for speed)
        source_map = {}
        source_        # Optimized batch processing for target data - FULL DATA MODE
        for batch_start in range(target_start_row, target_start_row + max_rows, batch_size):
            batch_end = min(batch_start + batch_size, target_start_row + max_rows)
            
            # Report progress every 600 rows for large datasets
            if (batch_start - target_start_row) % 600 == 0:
                print(f"🎯 Target batch {batch_start}-{batch_end}...")
                sys.stdout.flush()
            
            batch_updates = []  # Store updates for batch processing}  # For secondary comparison column
        max_rows = 1500  # Further reduce for faster processing
        batch_size = 50   # Process in batches to reduce memory usage
        
        print(f"🚀 OPTIMIZED: Processing up to {max_rows} rows in batches of {batch_size}...")
        sys.stdout.flush()tting preservation
"""
import sys
import json
import argparse
import time
import os
import xlwings as xw

# Configure encoding for Windows console
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def column_letter_to_number(col_str):
    """Convert Excel column letter to number (A=1, B=2, etc.)"""
    num = 0
    for c in col_str.upper():
        num = num * 26 + (ord(c) - ord('A')) + 1
    return num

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

def process_excel_with_xlwings(source_file, source_sheet, source_compare_col, source_data_col, source_start_row,
                              target_file, target_sheet, target_compare_col, target_data_col, target_start_row,
                              source_compare_col2=None, target_compare_col2=None):
    """Process Excel using xlwings with perfect formatting preservation and multiple comparison columns"""
    
    app = None
    source_wb = None
    target_wb = None
    
    try:
        import time
        process_start = time.time()
        
        print("="*60)
        print("🚀 ENHANCED EXCEL PROCESSOR - STARTING")
        print("="*60)
        print(f"Starting xlwings Excel processing...")
        sys.stdout.flush()
        
        # Start Excel application (invisible)
        app = xw.App(visible=False, add_book=False)
        
        # Convert column letters to numbers
        source_compare_num = column_letter_to_number(source_compare_col)
        source_data_num = column_letter_to_number(source_data_col)
        target_compare_num = column_letter_to_number(target_compare_col)
        target_data_num = column_letter_to_number(target_data_col)
        
        # Convert secondary comparison columns if provided
        source_compare_num2 = None
        target_compare_num2 = None
        if source_compare_col2:
            source_compare_num2 = column_letter_to_number(source_compare_col2)
        if target_compare_col2:
            target_compare_num2 = column_letter_to_number(target_compare_col2)
        
        print(f"Loading source file: {source_file}")
        source_wb = app.books.open(source_file)
        source_ws = source_wb.sheets[source_sheet]
        
        print(f"Reading source data from columns {source_compare_col}({source_compare_num}) and {source_data_col}({source_data_num})")
        if source_compare_col2:
            print(f"Secondary comparison column: {source_compare_col2}({source_compare_num2})")
        
        # SMART DATA DETECTION - Find actual data range
        print("🔍 Scanning for actual data range...")
        sys.stdout.flush()
        
        # Quick scan to find last row with data
        last_data_row = source_start_row
        scan_step = 100  # Check every 100 rows for speed
        
        for check_row in range(source_start_row, source_start_row + 8000, scan_step):
            try:
                cell_value = source_ws.cells(check_row, source_compare_num).value
                if cell_value is not None and str(cell_value).strip():
                    last_data_row = check_row
                else:
                    # If no data found, do detailed scan backwards
                    for detailed_row in range(check_row - scan_step, check_row):
                        try:
                            detail_value = source_ws.cells(detailed_row, source_compare_num).value
                            if detail_value is not None and str(detail_value).strip():
                                last_data_row = detailed_row
                        except:
                            break
                    break
            except:
                break
        
        actual_data_rows = last_data_row - source_start_row + 1
        max_rows = min(actual_data_rows + 100, 6000)  # Add buffer but cap at 6000
        
        print(f"📊 Data range detected: {actual_data_rows} rows, processing up to {max_rows}")
        sys.stdout.flush()
        
        # Read source data and create mapping - FULL DATA PROCESSING
        source_map = {}
        source_map2 = {}  # For secondary comparison column
        batch_size = 300  # Optimize batch size for large data
        
        print(f"🔍 SMART MODE: {max_rows} rows with batch size {batch_size}")
        sys.stdout.flush()
        
        print(f"Processing source data from row {source_start_row} to {source_start_row + max_rows}...")
        processed_count = 0
        
        # Optimized batch processing for source data
        for batch_start in range(source_start_row, source_start_row + max_rows, batch_size):
            batch_end = min(batch_start + batch_size, source_start_row + max_rows)
            
            # Report progress every 600 rows for large datasets
            if (batch_start - source_start_row) % 600 == 0:
                print(f"📊 Source batch {batch_start}-{batch_end}...")
                sys.stdout.flush()
            
            for row_idx in range(batch_start, batch_end):
                try:
                    compare_val = source_ws.cells(row_idx, source_compare_num).value
                    data_val = source_ws.cells(row_idx, source_data_num).value
                    
                    if compare_val is not None and data_val is not None:
                        compare_str = normalize_value(compare_val)
                        data_str = normalize_value(data_val)
                        
                        if compare_str and data_str:
                            source_map[compare_str] = data_str
                            processed_count += 1
                            
                    # Handle secondary comparison column if provided
                    if source_compare_col2 and source_compare_num2:
                        compare_val2 = source_ws.cells(row_idx, source_compare_num2).value
                        if compare_val2 is not None and data_val is not None:
                            compare_str2 = normalize_value(compare_val2)
                            data_str = normalize_value(data_val)
                            
                            if compare_str2 and data_str:
                                source_map2[compare_str2] = data_str
                                
                except Exception as e:
                    # Skip rows with errors
                    continue
            
            # Log batch progress
            print(f"✅ Batch completed. Total processed: {processed_count}")
            sys.stdout.flush()
        
        # Close source workbook
        source_wb.close()
        source_wb = None
        
        print(f"Found {len(source_map)} primary mappings")
        if source_map2:
            print(f"Found {len(source_map2)} secondary mappings")
            
        # Debug: Show some sample mappings
        print("\n=== SAMPLE SOURCE MAPPINGS ===")
        print("Primary mappings (first 10):")
        for i, (key, value) in enumerate(list(source_map.items())[:10]):
            print(f"  '{key}' -> '{value}'")
        
        if source_map2:
            print("Secondary mappings (first 10):")
            for i, (key, value) in enumerate(list(source_map2.items())[:10]):
                print(f"  '{key}' -> '{value}'")
        print("=== END SAMPLE MAPPINGS ===\n")
        
        total_mappings = len(source_map) + len(source_map2)
        if total_mappings == 0:
            return {
                "success": False,
                "error": "No valid source data found",
                "message": "No valid mappings found in source file"
            }
        
        print(f"Loading target file: {target_file}")
        target_wb = app.books.open(target_file)
        target_ws = target_wb.sheets[target_sheet]
        
        print(f"Processing target data from columns {target_compare_col}({target_compare_num}) to {target_data_col}({target_data_num})")
        if target_compare_col2:
            print(f"Secondary target comparison column: {target_compare_col2}({target_compare_num2})")
        
        # Process target data with batch optimization
        matched_count = 0
        updated_count = 0
        target_only_count = 0
        
        print(f"Processing target data from row {target_start_row} to {target_start_row + max_rows}...")
        
        # Optimized batch processing for target data
        for batch_start in range(target_start_row, target_start_row + max_rows, batch_size):
            batch_end = min(batch_start + batch_size, target_start_row + max_rows)
            
            print(f"🎯 Processing target batch {batch_start}-{batch_end}...")
            sys.stdout.flush()
            
            batch_updates = []  # Store updates for batch processing
            
            for row_idx in range(batch_start, batch_end):
                try:
                    target_compare_val = target_ws.cells(row_idx, target_compare_num).value
                    target_data_val = target_ws.cells(row_idx, target_data_num).value
                    
                    if target_compare_val is not None:
                        target_compare_str = normalize_value(target_compare_val)
                        
                        found_match = False
                        new_data = None
                        match_type = ""
                        
                        # Try primary comparison first
                        if target_compare_str and target_compare_str in source_map:
                            new_data = source_map[target_compare_str]
                            found_match = True
                            match_type = "primary"
                        
                        # Also try secondary comparison if available (OR logic, not ELSE)
                        if target_compare_col2 and target_compare_num2 and source_map2:
                            target_compare_val2 = target_ws.cells(row_idx, target_compare_num2).value
                            if target_compare_val2 is not None:
                                target_compare_str2 = normalize_value(target_compare_val2)
                                
                                # If no primary match found, try secondary
                                if not found_match and target_compare_str2 and target_compare_str2 in source_map2:
                                    new_data = source_map2[target_compare_str2]
                                    found_match = True
                                    match_type = "secondary"
                        
                        if found_match and new_data:
                            # Store update for batch processing
                            batch_updates.append({
                                'row': row_idx,
                                'value': new_data,
                                'type': match_type
                            })
                            matched_count += 1
                            
                            # Check if data was actually updated
                            current_target_data = normalize_value(target_data_val)
                            if current_target_data != new_data:
                                updated_count += 1
                        else:
                            # No match found - mark as "target only" with red color
                            if target_compare_str:  # Only if there's actually data to compare
                                target_only_count += 1
                                # Set red background color for the comparison cell
                                target_ws.cells(row_idx, target_compare_num).color = (255, 200, 200)  # Light red
                    else:
                        # FIXED: Don't break on empty cells, just continue
                        # Some rows might be empty in the middle of data
                        continue
                        
                except Exception as e:
                    continue
            
            # Apply batch updates
            for update in batch_updates:
                target_ws.cells(update['row'], target_data_num).value = update['value']
            
            # Log batch progress
            print(f"✅ Target batch completed. Matches: {len(batch_updates)}")
            sys.stdout.flush()
        
        # Save the target file with a new name to indicate it's been updated
        import time
        timestamp = int(time.time())
        
        # Generate new filename
        target_filename_parts = target_file.rsplit('.', 1)
        if len(target_filename_parts) == 2:
            new_filename = f"{target_filename_parts[0]}_updated_{timestamp}.{target_filename_parts[1]}"
        else:
            new_filename = f"{target_file}_updated_{timestamp}"
        
        # Save with optimized performance settings
        print("💾 Saving file with optimizations...")
        sys.stdout.flush()
        
        # Disable calculation and screen updating for faster save
        app.calculation = 'manual'
        app.screen_updating = False
        
        target_wb.save(new_filename)
        
        # Re-enable after save
        app.calculation = 'automatic'
        app.screen_updating = True
        
        target_wb.close()
        target_wb = None
        
        print(f"🎉 Processing complete! File saved in {time.time() - process_start:.1f}s")
        print(f"📊 Results: {matched_count} matches, {updated_count} updates, {target_only_count} target-only")
        print(f"📁 Updated file: {new_filename}")
        sys.stdout.flush()
        
        # Extract just the filename without path for response
        import os
        updated_filename = os.path.basename(new_filename)
        
        return {
            "success": True,
            "message": f"Successfully processed {matched_count} matches, updated {updated_count} cells, marked {target_only_count} as target-only",
            "matched_count": matched_count,
            "updated_count": updated_count,
            "target_only_count": target_only_count,
            "source_mappings": len(source_map),
            "secondary_mappings": len(source_map2) if source_map2 else 0,
            "updated_filename": updated_filename
        }
        
    except Exception as e:
        error_msg = f"Error in xlwings processing: {str(e)}"
        print(error_msg)
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "error": error_msg
        }
    finally:
        # Clean up Excel objects
        try:
            if source_wb:
                source_wb.close()
        except:
            pass
        try:
            if target_wb:
                target_wb.close()
        except:
            pass
        try:
            if app:
                app.quit()
        except:
            pass

if __name__ == "__main__":
    try:
        parser = argparse.ArgumentParser(description='Process Excel files with xlwings')
        parser.add_argument('--source-file', required=True, help='Source Excel file')
        parser.add_argument('--source-sheet', required=True, help='Source sheet name')
        parser.add_argument('--source-compare-col', required=True, help='Source comparison column (e.g., A)')
        parser.add_argument('--source-data-col', required=True, help='Source data column (e.g., B)')
        parser.add_argument('--source-start-row', type=int, required=True, help='Source start row number')
        parser.add_argument('--target-file', required=True, help='Target Excel file')
        parser.add_argument('--target-sheet', required=True, help='Target sheet name')
        parser.add_argument('--target-compare-col', required=True, help='Target comparison column (e.g., A)')
        parser.add_argument('--target-data-col', required=True, help='Target data column (e.g., B)')
        parser.add_argument('--target-start-row', type=int, required=True, help='Target start row number')
        
        # Optional secondary comparison columns
        parser.add_argument('--source-compare-col2', help='Secondary source comparison column (e.g., C)')
        parser.add_argument('--target-compare-col2', help='Secondary target comparison column (e.g., C)')
        
        args = parser.parse_args()
        
        print(f"Starting Excel processing with xlwings...")
        sys.stdout.flush()
        
        result = process_excel_with_xlwings(
            args.source_file, args.source_sheet, args.source_compare_col, args.source_data_col, args.source_start_row,
            args.target_file, args.target_sheet, args.target_compare_col, args.target_data_col, args.target_start_row,
            args.source_compare_col2, args.target_compare_col2
        )
        
        # Ensure JSON is properly formatted and complete
        print("=== FINAL RESULT ===")
        json_output = json.dumps(result, ensure_ascii=False, indent=2)
        print(json_output)
        print("=== END RESULT ===")
        sys.stdout.flush()
        
    except Exception as e:
        error_result = {
            "success": False,
            "error": f"Script execution error: {str(e)}",
            "message": "Python script failed with exception"
        }
        print("=== ERROR RESULT ===")
        print(json.dumps(error_result, ensure_ascii=False, indent=2))
        print("=== END ERROR ===")
        sys.stdout.flush()
        import traceback
        traceback.print_exc()
        sys.exit(1)