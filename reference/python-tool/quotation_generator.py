import datetime
from config import *

class SolarQuotation:
    def __init__(self, customer_name="", customer_address="", 
                 panel_type="Polycrystalline", num_panels=10,
                 installation_location="", contact_info=None):
        self.customer_name = customer_name
        self.customer_address = customer_address
        self.panel_type = panel_type
        self.num_panels = num_panels
        self.installation_location = installation_location
        self.contact_info = contact_info or {}
        self.date = datetime.date.today()
        self.quotation_number = self._generate_quotation_number()
        
    def _generate_quotation_number(self):
        return f"SQ-{self.date.strftime('%Y%m%d')}-{hash(self.customer_name) % 10000:04d}"
    
    def calculate_total_cost(self):
        panel_price = DEFAULT_PANEL_PRICES.get(self.panel_type, 3000)
        panel_cost = panel_price * self.num_panels
        installation_cost = DEFAULT_INSTALLATION_COST * self.num_panels
        subtotal = panel_cost + installation_cost
        tax_amount = subtotal * DEFAULT_GST_RATE
        total_cost = subtotal + tax_amount
        
        return {
            'panel_cost': panel_cost,
            'installation_cost': installation_cost,
            'subtotal': subtotal,
            'tax_amount': tax_amount,
            'total_cost': total_cost,
            'panel_price': panel_price
        }
    
    def generate_quotation_text(self):
        costs = self.calculate_total_cost()
        
        quotation = f"""
{'='*60}
          {BUSINESS_NAME}
           {LEGAL_NAME}
      Registration No: {REGISTRATION_NUMBER}
{'='*60}

QUOTATION NO: {self.quotation_number}
DATE: {self.date.strftime('%d/%m/%Y')}

TO:
{self.customer_name}
{self.customer_address}

SUBJECT: Solar Panel Installation Quotation

PRODUCT DETAILS:
----------------
Panel Type: {self.panel_type}
Number of Panels: {self.num_panels}
Installation Location: {self.installation_location}

COST BREAKDOWN:
---------------
Panel Cost ({costs['panel_price']:,.0f} x {self.num_panels}): ₹{costs['panel_cost']:,.2f}
Installation Cost ({DEFAULT_INSTALLATION_COST:,} x {self.num_panels}): ₹{costs['installation_cost']:,.2f}
Subtotal: ₹{costs['subtotal']:,.2f}
GST (18%): ₹{costs['tax_amount']:,.2f}
TOTAL COST: ₹{costs['total_cost']:,.2f}

TERMS & CONDITIONS:
-------------------
1. This quotation is valid for 30 days from the date of issue
2. Payment terms: 50% advance, balance upon completion
3. Warranty: 10-year product warranty on panels
4. Installation includes mounting hardware and electrical connections
5. Final installation date to be confirmed upon payment confirmation

FOR ANY QUERY:
-------------
{OWNER_NAME}
Phone: {CONTACT_PHONE}
Email: {CONTACT_EMAIL}

Thank you for considering Krishna Enterprises for your solar energy needs.
{'='*60}
"""
        return quotation
    
    def save_quotation(self, filename=None):
        if not filename:
            filename = f"quotation_{self.quotation_number}.txt"
        
        with open(filename, 'w') as f:
            f.write(self.generate_quotation_text())
        
        return filename