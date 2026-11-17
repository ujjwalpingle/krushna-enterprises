#!/usr/bin/env python3
"""
Test script to verify the solar quotation generator system works correctly.
"""

from quotation_generator import SolarQuotation
from config import *

def test_basic_quotation():
    """Test basic quotation generation"""
    print("Testing basic quotation generation...")
    
    # Create a sample quotation
    quotation = SolarQuotation(
        customer_name="John Smith",
        customer_address="123 Main St, Anytown",
        panel_type="Polycrystalline",
        num_panels=20,
        installation_location="Residential Property"
    )
    
    # Generate and display the quotation
    text = quotation.generate_quotation_text()
    print("Generated Quotation:")
    print("="*60)
    print(text[:500] + "..." if len(text) > 500 else text)
    print("="*60)
    
    # Test cost calculation
    costs = quotation.calculate_total_cost()
    print(f"\nCost Breakdown:")
    print(f"Panel Cost: ₹{costs['panel_cost']:,.2f}")
    print(f"Installation Cost: ₹{costs['installation_cost']:,.2f}")
    print(f"Subtotal: ₹{costs['subtotal']:,.2f}")
    print(f"GST (18%): ₹{costs['tax_amount']:,.2f}")
    print(f"Total Cost: ₹{costs['total_cost']:,.2f}")
    
    # Test saving
    filename = quotation.save_quotation("test_quotation.txt")
    print(f"\nQuotation saved to: {filename}")
    
    print("\nBasic test completed successfully!")

if __name__ == "__main__":
    test_basic_quotation()