// FILE: src/services/productLookup.ts
// PRODUCT DATABASE LOOKUP SERVICE FOR UPC/EAN CODES

export interface ProductLookupResult {
  found: boolean
  product?: {
    name: string
    brand?: string
    description?: string
    category?: string
    image?: string
    upc: string
    ean?: string
  }
  source?: string
  error?: string
}

class ProductLookupService {
  private readonly APIs = [
    {
      name: 'UPC Database',
      url: 'https://api.upcitemdb.com/prod/trial/lookup',
      free: true,
      rateLimit: '100/day'
    },
    {
      name: 'Open Food Facts',
      url: 'https://world.openfoodfacts.org/api/v0/product',
      free: true,
      rateLimit: 'unlimited'
    },
    {
      name: 'Barcode Lookup',
      url: 'https://api.barcodelookup.com/v3/products',
      free: false, // requires API key
      rateLimit: '100/month free'
    }
  ]

  /**
   * Look up product information by UPC/EAN code
   */
  async lookupProduct(barcode: string): Promise<ProductLookupResult> {
    const cleanBarcode = this.cleanBarcode(barcode)
    
    if (!this.isValidUPCEAN(cleanBarcode)) {
      return {
        found: false,
        error: 'Invalid UPC/EAN format'
      }
    }

    // Try multiple lookup services in order of preference
    const lookupMethods = [
      () => this.lookupUPCDatabase(cleanBarcode),
      () => this.lookupOpenFoodFacts(cleanBarcode),
      () => this.lookupFallback(cleanBarcode)
    ]

    for (const lookup of lookupMethods) {
      try {
        const result = await lookup()
        if (result.found) {
          console.log(`Product found via ${result.source}:`, result.product)
          return result
        }
      } catch (error) {
        console.warn('Lookup method failed:', error)
        continue
      }
    }

    return {
      found: false,
      error: 'Product not found in any database'
    }
  }

  /**
   * UPC Database API (free, 100 requests/day)
   */
  private async lookupUPCDatabase(barcode: string): Promise<ProductLookupResult> {
    try {
      const response = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Eldocity-POS/1.0'
        }
      })

      if (!response.ok) {
        throw new Error(`UPC Database API error: ${response.status}`)
      }

      const data = await response.json()
      
      if (data.code === 'OK' && data.items && data.items.length > 0) {
        const item = data.items[0]
        return {
          found: true,
          product: {
            name: item.title || 'Unknown Product',
            brand: item.brand || undefined,
            description: item.description || undefined,
            category: item.category || undefined,
            image: item.images?.[0] || undefined,
            upc: barcode,
            ean: item.ean || undefined
          },
          source: 'UPC Database'
        }
      }

      return { found: false, source: 'UPC Database' }
    } catch (error) {
      console.error('UPC Database lookup failed:', error)
      throw error
    }
  }

  /**
   * Open Food Facts API (free, unlimited)
   */
  private async lookupOpenFoodFacts(barcode: string): Promise<ProductLookupResult> {
    try {
      const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Eldocity-POS/1.0'
        }
      })

      if (!response.ok) {
        throw new Error(`Open Food Facts API error: ${response.status}`)
      }

      const data = await response.json()
      
      if (data.status === 1 && data.product) {
        const product = data.product
        return {
          found: true,
          product: {
            name: product.product_name || product.product_name_en || 'Unknown Product',
            brand: product.brands || undefined,
            description: product.generic_name || product.generic_name_en || undefined,
            category: product.categories || undefined,
            image: product.image_url || product.image_front_url || undefined,
            upc: barcode,
            ean: product.code || undefined
          },
          source: 'Open Food Facts'
        }
      }

      return { found: false, source: 'Open Food Facts' }
    } catch (error) {
      console.error('Open Food Facts lookup failed:', error)
      throw error
    }
  }

  /**
   * Fallback method - try to extract info from barcode structure
   */
  private async lookupFallback(barcode: string): Promise<ProductLookupResult> {
    // For certain barcode ranges, we can infer basic information
    const countryCode = this.getCountryFromBarcode(barcode)
    
    if (countryCode) {
      return {
        found: true,
        product: {
          name: `Product ${barcode}`,
          description: `Product from ${countryCode}`,
          upc: barcode
        },
        source: 'Barcode Analysis'
      }
    }

    return { found: false, source: 'Fallback' }
  }

  /**
   * Clean and normalize barcode
   */
  private cleanBarcode(barcode: string): string {
    return barcode.replace(/[^0-9]/g, '')
  }

  /**
   * Validate UPC/EAN format
   */
  private isValidUPCEAN(barcode: string): boolean {
    const length = barcode.length
    return length === 8 || length === 12 || length === 13 || length === 14
  }

  /**
   * Get country information from barcode prefix
   */
  private getCountryFromBarcode(barcode: string): string | null {
    const prefix = barcode.substring(0, 3)
    const prefixNum = parseInt(prefix)

    // Common GS1 country codes
    const countryCodes: { [key: string]: string } = {
      '000-019': 'US & Canada',
      '020-029': 'In-Store',
      '030-039': 'US Drugs',
      '040-049': 'Used to issue restricted circulation numbers',
      '050-059': 'GS1 US reserved for future use',
      '060-099': 'US & Canada',
      '100-139': 'United States',
      '200-299': 'Used to issue restricted circulation numbers',
      '300-379': 'France and Monaco',
      '380': 'Bulgaria',
      '383': 'Slovenia',
      '385': 'Croatia',
      '387': 'Bosnia and Herzegovina',
      '400-440': 'Germany',
      '450-459': 'Japan',
      '460-469': 'Russia',
      '470': 'Kyrgyzstan',
      '471': 'Taiwan',
      '474': 'Estonia',
      '475': 'Latvia',
      '476': 'Azerbaijan',
      '477': 'Lithuania',
      '478': 'Uzbekistan',
      '479': 'Sri Lanka',
      '480': 'Philippines',
      '481': 'Belarus',
      '482': 'Ukraine',
      '484': 'Moldova',
      '485': 'Armenia',
      '486': 'Georgia',
      '487': 'Kazakhstan',
      '488': 'Tajikistan',
      '489': 'Hong Kong SAR',
      '490-499': 'Japan',
      '500-509': 'United Kingdom',
      '520-521': 'Greece',
      '528': 'Lebanon',
      '529': 'Cyprus',
      '530': 'Albania',
      '531': 'North Macedonia',
      '535': 'Malta',
      '539': 'Ireland',
      '540-549': 'Belgium & Luxembourg',
      '560': 'Portugal',
      '569': 'Iceland',
      '570-579': 'Denmark',
      '590': 'Poland',
      '594': 'Romania',
      '599': 'Hungary',
      '600-601': 'South Africa',
      '603': 'Ghana',
      '604': 'Senegal',
      '608': 'Bahrain',
      '609': 'Mauritius',
      '611': 'Morocco',
      '613': 'Algeria',
      '615': 'Nigeria',
      '616': 'Kenya',
      '618': 'Ivory Coast',
      '619': 'Tunisia',
      '620': 'Tanzania',
      '621': 'Syria',
      '622': 'Egypt',
      '624': 'Libya',
      '625': 'Jordan',
      '626': 'Iran',
      '627': 'Kuwait',
      '628': 'Saudi Arabia',
      '629': 'United Arab Emirates',
      '640-649': 'Finland',
      '690-699': 'China',
      '700-709': 'Norway',
      '729': 'Israel',
      '730-739': 'Sweden',
      '740': 'Guatemala',
      '741': 'El Salvador',
      '742': 'Honduras',
      '743': 'Nicaragua',
      '744': 'Costa Rica',
      '745': 'Panama',
      '746': 'Dominican Republic',
      '750': 'Mexico',
      '754-755': 'Canada',
      '759': 'Venezuela',
      '760-769': 'Switzerland and Liechtenstein',
      '770-771': 'Colombia',
      '773': 'Uruguay',
      '775': 'Peru',
      '777': 'Bolivia',
      '778-779': 'Argentina',
      '780': 'Chile',
      '784': 'Paraguay',
      '786': 'Ecuador',
      '789-790': 'Brazil',
      '800-839': 'Italy, San Marino and Vatican City',
      '840-849': 'Spain and Andorra',
      '850': 'Cuba',
      '858': 'Slovakia',
      '859': 'Czech Republic',
      '860': 'Serbia',
      '865': 'Mongolia',
      '867': 'North Korea',
      '868-869': 'Turkey',
      '870-879': 'Netherlands',
      '880': 'South Korea',
      '884': 'Cambodia',
      '885': 'Thailand',
      '888': 'Singapore',
      '890': 'India',
      '893': 'Vietnam',
      '896': 'Pakistan',
      '899': 'Indonesia',
      '900-919': 'Austria',
      '930-939': 'Australia',
      '940-949': 'New Zealand',
      '950': 'GS1 Global Office',
      '951': 'GS1 Global Office',
      '955': 'Malaysia',
      '958': 'Macau SAR'
    }

    // Find matching country code range
    for (const [range, country] of Object.entries(countryCodes)) {
      if (range.includes('-')) {
        const [start, end] = range.split('-').map(Number)
        if (prefixNum >= start && prefixNum <= end) {
          return country
        }
      } else if (prefixNum === parseInt(range)) {
        return country
      }
    }

    return null
  }

  /**
   * Get detailed product suggestions for manual entry
   */
  async getProductSuggestions(query: string): Promise<string[]> {
    // This could integrate with your inventory or external APIs
    // For now, return empty array
    return []
  }
}

// Export singleton instance
export const productLookupService = new ProductLookupService()
export default productLookupService