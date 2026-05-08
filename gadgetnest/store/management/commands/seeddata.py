"""
Management command to seed initial data for Gadgetnest.
"""
from django.core.management.base import BaseCommand
from store.models import Collection, Category, Product
from django.contrib.auth.models import User


class Command(BaseCommand):
    help = 'Seeds the database with initial data for Gadgetnest'

    def handle(self, *args, **options):
        self.stdout.write('Seeding database...')

        # Create categories
        categories_data = [
            {'name': 'Laptops', 'slug': 'laptops', 'description': 'High-performance laptops for work and gaming'},
            {'name': 'Printers', 'slug': 'printers', 'description': 'Quality printers for home and office'},
            {'name': 'Routers', 'slug': 'routers', 'description': 'Fast and reliable networking equipment'},
            {'name': 'Accessories', 'slug': 'accessories', 'description': 'Essential computer accessories'},
            {'name': 'Computer Parts', 'slug': 'computer-parts', 'description': 'Upgrades and replacement parts'},
            {'name': 'Monitors', 'slug': 'monitors', 'description': 'Crystal clear displays'},
            {'name': 'Networking', 'slug': 'networking', 'description': 'Network switches and adapters'},
            {'name': 'Storage', 'slug': 'storage', 'description': 'Hard drives and SSDs'},
        ]

        categories = []
        for cat_data in categories_data:
            cat, created = Category.objects.get_or_create(
                slug=cat_data['slug'],
                defaults=cat_data
            )
            categories.append(cat)
            if created:
                self.stdout.write(f'Created category: {cat.name}')

        # Create collections
        collections_data = [
            {'name': 'Gaming Zone', 'slug': 'gaming-zone', 'description': 'Premium gaming equipment'},
            {'name': 'Office Essentials', 'slug': 'office-essentials', 'description': 'Must-have office gear'},
            {'name': 'Home Office', 'slug': 'home-office', 'description': 'Perfect for remote work'},
            {'name': 'Student Deals', 'slug': 'student-deals', 'description': 'Budget-friendly options for students'},
        ]

        collections = []
        for coll_data in collections_data:
            coll, created = Collection.objects.get_or_create(
                slug=coll_data['slug'],
                defaults=coll_data
            )
            collections.append(coll)
            if created:
                self.stdout.write(f'Created collection: {coll.name}')

        # Create products
        products_data = [
            # Laptops
            {
                'name': 'ProBook 15 - 15.6" Laptop',
                'slug': 'probook-15-laptop',
                'description': 'Powerful 15.6" laptop with Intel Core i7, 16GB RAM, 512GB SSD. Perfect for professionals and gamers.',
                'price': 999.99,
                'original_price': 1299.99,
                'category': categories[0],  # Laptops
                'collection': collections[1],  # Office Essentials
                'stock': 25,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/laptop1/400/400'
            },
            {
                'name': 'UltraSlim 14 - 14" Laptop',
                'slug': 'ultraslim-14-laptop',
                'description': 'Lightweight 14" laptop with AMD Ryzen 7, 8GB RAM, 256GB SSD. Ultra-portable design.',
                'price': 649.99,
                'original_price': 799.99,
                'category': categories[0],
                'collection': collections[2],  # Home Office
                'stock': 30,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/laptop2/400/400'
            },
            {
                'name': 'GameMaster Pro - Gaming Laptop',
                'slug': 'gamemaster-pro-gaming-laptop',
                'description': 'Ultimate gaming laptop with RTX 4060, Intel i9, 32GB RAM, 1TB SSD. Dominate any game.',
                'price': 1899.99,
                'original_price': 2199.99,
                'category': categories[0],
                'collection': collections[0],  # Gaming Zone
                'stock': 15,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/gaming/400/400'
            },
            # Printers
            {
                'name': 'OfficeJet Pro MFP',
                'slug': 'officejet-pro-mfp',
                'description': 'All-in-one wireless printer with scanner, copier, and fax. Perfect for home office.',
                'price': 249.99,
                'original_price': 299.99,
                'category': categories[1],
                'collection': collections[1],
                'stock': 20,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/printer1/400/400'
            },
            {
                'name': 'LaserFast B&W Printer',
                'slug': 'laserfast-bw-printer',
                'description': 'High-speed monochrome laser printer. Perfect for high-volume printing.',
                'price': 179.99,
                'original_price': 229.99,
                'category': categories[1],
                'collection': collections[1],
                'stock': 35,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/printer2/400/400'
            },
            {
                'name': 'PhotoSmart Color Printer',
                'slug': 'photosmart-color-printer',
                'description': 'Professional photo printer with 6-color ink system. Stunning photo quality.',
                'price': 149.99,
                'original_price': 199.99,
                'category': categories[1],
                'collection': None,
                'stock': 18,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/photo/400/400'
            },
            # Routers
            {
                'name': 'WiFi 6E Mesh Router',
                'slug': 'wifi-6e-mesh-router',
                'description': 'Next-gen WiFi 6E mesh system. Blazing fast speeds up to 6Gbps. Covers up to 5000 sq ft.',
                'price': 299.99,
                'original_price': 399.99,
                'category': categories[2],
                'collection': collections[0],
                'stock': 22,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/router1/400/400'
            },
            {
                'name': 'Dual Band WiFi Router',
                'slug': 'dual-band-wifi-router',
                'description': 'Reliable dual-band router with 4 external antennas. Perfect for streaming and gaming.',
                'price': 79.99,
                'original_price': 99.99,
                'category': categories[2],
                'collection': collections[3],
                'stock': 45,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/router2/400/400'
            },
            {
                'name': 'Business Grade Router',
                'slug': 'business-grade-router',
                'description': 'Enterprise-level router with VPN support, QoS, and advanced security features.',
                'price': 189.99,
                'original_price': 249.99,
                'category': categories[2],
                'collection': collections[1],
                'stock': 15,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/router3/400/400'
            },
            # Accessories
            {
                'name': 'Wireless Ergonomic Mouse',
                'slug': 'wireless-ergonomic-mouse',
                'description': 'Comfortable wireless mouse with precision tracking. 2.4GHz connection.',
                'price': 29.99,
                'original_price': 39.99,
                'category': categories[3],
                'collection': collections[3],
                'stock': 100,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/mouse1/400/400'
            },
            {
                'name': 'USB-C Hub 7-in-1',
                'slug': 'usb-c-hub-7-in-1',
                'description': 'Multi-port adapter with HDMI, USB 3.0, SD card reader, and PD charging.',
                'price': 49.99,
                'original_price': 69.99,
                'category': categories[3],
                'collection': collections[2],
                'stock': 75,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/hub/400/400'
            },
            {
                'name': 'Mechanical Gaming Keyboard',
                'slug': 'mechanical-gaming-keyboard',
                'description': 'RGB mechanical keyboard with blue switches. Programmable macros and media keys.',
                'price': 89.99,
                'original_price': 119.99,
                'category': categories[3],
                'collection': collections[0],
                'stock': 40,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/keyboard/400/400'
            },
            # Computer Parts
            {
                'name': '16GB DDR4 RAM Module',
                'slug': '16gb-ddr4-ram-module',
                'description': 'High-performance 16GB DDR4 3200MHz desktop RAM. Boost your system.',
                'price': 59.99,
                'original_price': 79.99,
                'category': categories[4],
                'collection': None,
                'stock': 60,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/ram/400/400'
            },
            {
                'name': '1TB NVMe SSD',
                'slug': '1tb-nvme-ssd',
                'description': 'Lightning fast 1TB NVMe SSD with read speeds up to 3500MB/s.',
                'price': 89.99,
                'original_price': 119.99,
                'category': categories[4],
                'collection': collections[0],
                'stock': 50,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/ssd/400/400'
            },
            # Monitors
            {
                'name': '27" 4K UHD Monitor',
                'slug': '27-4k-uhd-monitor',
                'description': 'Crisp 27" 4K display with IPS panel. Perfect for creative professionals.',
                'price': 349.99,
                'original_price': 449.99,
                'category': categories[5],
                'collection': collections[1],
                'stock': 20,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/monitor1/400/400'
            },
            {
                'name': '24" Full HD Gaming Monitor',
                'slug': '24-full-hd-gaming-monitor',
                'description': '144Hz gaming monitor with 1ms response time. FreeSync compatible.',
                'price': 179.99,
                'original_price': 229.99,
                'category': categories[5],
                'collection': collections[0],
                'stock': 30,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/monitor2/400/400'
            },
            # Networking
            {
                'name': '8-Port Gigabit Switch',
                'slug': '8-port-gigabit-switch',
                'description': ' unmanaged Gigabit switch. Plug and play. Perfect for small networks.',
                'price': 34.99,
                'original_price': 44.99,
                'category': categories[6],
                'collection': collections[1],
                'stock': 55,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/switch/400/400'
            },
            {
                'name': 'USB WiFi Adapter',
                'slug': 'usb-wifi-adapter',
                'description': 'Dual-band USB WiFi adapter. AC1200 speeds. Works with any desktop or laptop.',
                'price': 24.99,
                'original_price': 34.99,
                'category': categories[6],
                'collection': collections[3],
                'stock': 80,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/wifi/400/400'
            },
            # Storage
            {
                'name': '2TB External HDD',
                'slug': '2tb-external-hdd',
                'description': 'Portable 2TB hard drive with USB 3.0. Fast and reliable storage.',
                'price': 59.99,
                'original_price': 79.99,
                'category': categories[7],
                'collection': None,
                'stock': 65,
                'is_featured': False,
                'image_url': 'https://picsum.photos/seed/hdd/400/400'
            },
            {
                'name': '500GB Portable SSD',
                'slug': '500gb-portable-ssd',
                'description': 'Ultra-fast 500GB portable SSD. Up to 1050MB/s read speeds. Compact design.',
                'price': 69.99,
                'original_price': 89.99,
                'category': categories[7],
                'collection': collections[2],
                'stock': 40,
                'is_featured': True,
                'image_url': 'https://picsum.photos/seed/nvme/400/400'
            },
        ]

        for prod_data in products_data:
            prod, created = Product.objects.get_or_create(
                slug=prod_data['slug'],
                defaults=prod_data
            )
            if created:
                self.stdout.write(f'Created product: {prod.name}')

        self.stdout.write(self.style.SUCCESS('Database seeded successfully!'))
