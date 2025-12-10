// PDF Generator Utility
// Generates PDF from HTML content using jsPDF and html2canvas

import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

/**
 * Generate PDF from HTML element
 * @param element - HTML element to convert to PDF
 * @param filename - Name of the PDF file
 * @param options - Optional configuration
 */
export async function generatePDFFromElement(
  element: HTMLElement,
  filename: string = 'document.pdf',
  options: {
    format?: 'a4' | 'letter'
    orientation?: 'portrait' | 'landscape'
    margin?: number
    quality?: number
  } = {}
): Promise<void> {
  const {
    format = 'a4',
    orientation = 'portrait',
    margin = 10,
    quality = 1
  } = options

  try {
    // Create canvas from HTML element
    const canvas = await html2canvas(element, {
      scale: quality,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: element.scrollWidth,
      height: element.scrollHeight,
    })

    const imgData = canvas.toDataURL('image/png')
    
    // Calculate PDF dimensions
    const imgWidth = canvas.width
    const imgHeight = canvas.height
    
    // Create PDF
    const pdf = new jsPDF({
      orientation: orientation === 'landscape' ? 'landscape' : 'portrait',
      unit: 'mm',
      format: format,
    })

    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = pdf.internal.pageSize.getHeight()
    
    // Calculate scaling to fit page
    const widthRatio = (pdfWidth - margin * 2) / imgWidth
    const heightRatio = (pdfHeight - margin * 2) / imgHeight
    const ratio = Math.min(widthRatio, heightRatio)
    
    const scaledWidth = imgWidth * ratio
    const scaledHeight = imgHeight * ratio
    
    // Center the image on the page
    const xOffset = (pdfWidth - scaledWidth) / 2
    const yOffset = margin
    
    // Add image to PDF
    pdf.addImage(imgData, 'PNG', xOffset, yOffset, scaledWidth, scaledHeight)
    
    // Handle multi-page documents if content is taller than one page
    let heightLeft = scaledHeight
    let position = yOffset
    
    while (heightLeft >= pdfHeight - margin * 2) {
      position = heightLeft - scaledHeight + margin
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', xOffset, position, scaledWidth, scaledHeight)
      heightLeft -= pdfHeight - margin * 2
    }
    
    // Save PDF
    pdf.save(filename)
  } catch (error) {
    console.error('Error generating PDF:', error)
    throw new Error('Failed to generate PDF')
  }
}

/**
 * Generate PDF from HTML string
 * @param htmlString - HTML content as string
 * @param filename - Name of the PDF file
 * @param options - Optional configuration
 */
export async function generatePDFFromHTML(
  htmlString: string,
  filename: string = 'document.pdf',
  options: {
    format?: 'a4' | 'letter'
    orientation?: 'portrait' | 'landscape'
    margin?: number
    quality?: number
  } = {}
): Promise<void> {
  // Create a temporary container
  const container = document.createElement('div')
  container.style.position = 'absolute'
  container.style.left = '-9999px'
  container.style.width = '800px'
  container.innerHTML = htmlString
  
  document.body.appendChild(container)
  
  try {
    await generatePDFFromElement(container, filename, options)
  } finally {
    // Clean up
    document.body.removeChild(container)
  }
}

