import json
import os
import random
from datetime import datetime, timedelta

path = os.path.join(os.path.dirname(__file__), 'data_10rb.json')
with open(path, 'r', encoding='utf-8') as f:
    data = json.load(f)

if len(data) >= 10000:
    print(f'Jumlah data sudah {len(data)}. Tidak ada penambahan yang diperlukan.')
    raise SystemExit(0)

rng = random.Random(42)
regions = ['South', 'North', 'East', 'West']
cities = {
    'South': ['Bangalore', 'Chennai', 'Hyderabad', 'Coimbatore'],
    'North': ['Delhi', 'Lucknow', 'Jaipur', 'Kanpur'],
    'East': ['Kolkata', 'Patna', 'Bhubaneswar', 'Ranchi'],
    'West': ['Mumbai', 'Pune', 'Ahmedabad', 'Surat'],
}
sub_categories = ['Wall Decor', 'Lighting', 'Rugs', 'Cushions', 'Plants', 'Frames', 'Mirrors', 'Clocks', 'Shelves']
payment_modes = ['Debit Card', 'Credit Card', 'UPI', 'Cash on Delivery', 'Net Banking']

start_id = max(item['Order ID'] for item in data) + 1
start_date = datetime(2023, 1, 1)

for idx in range(len(data) + 1, 10001):
    region = regions[(idx + 2) % len(regions)]
    city = cities[region][(idx + 1) % len(cities[region])]
    sub_category = sub_categories[(idx + 3) % len(sub_categories)]
    product_name = f"{sub_category} {chr(65 + (idx % 26))}{idx % 100:02d}"
    quantity = 1 + (idx % 5)
    unit_price = 1200 + ((idx * 37) % 9000)
    discount = (idx % 11) * 5
    sales = round(unit_price * quantity * (1 - discount / 100), 2)
    profit = round(sales * 0.18 + (idx % 7) * 120 + (idx % 5) * 40, 2)
    order_date = (start_date + timedelta(days=(idx * 7) % 730)).strftime('%Y-%m-%d')

    data.append({
        'Order ID': start_id + (idx - (len(data) + 1)),
        'Order Date': order_date,
        'Customer Name': f'Customer {idx}',
        'Region': region,
        'City': city,
        'Category': 'Decor Home',
        'Sub-Category': sub_category,
        'Product Name': product_name,
        'Quantity': quantity,
        'Unit Price': unit_price,
        'Discount': discount,
        'Sales': sales,
        'Profit': profit,
        'Payment Mode': payment_modes[(idx + 2) % len(payment_modes)],
    })

with open(path, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
    f.write('\n')

print(f'File diperbarui. Total data sekarang: {len(data)}')
print('Contoh data terkahir:', data[-1]['Category'], data[-1]['Product Name'], data[-1]['Sales'])
