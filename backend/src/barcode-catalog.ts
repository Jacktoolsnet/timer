/** bwip-js 4.11.4 symbolList metadata (MIT; see generated license notices).
 * Intentionally excluded: raw/symbol primitives and Swiss QR-bill (needs dedicated validation).
 * Keep examples/defaults reviewed and test every entry on upgrades. */
export interface BarcodeFormat {id:string;name:string;example:string;category:'linear'|'matrix'|'gs1'|'postal';defaults:Record<string,string|number|boolean>}
export const barcodeFormats:BarcodeFormat[] = [
  {
    "id": "ean5",
    "name": "EAN-5 (5 digit addon)",
    "example": "90200",
    "category": "linear",
    "defaults": {
      "guardwhitespace": true
    }
  },
  {
    "id": "ean2",
    "name": "EAN-2 (2 digit addon)",
    "example": "05",
    "category": "linear",
    "defaults": {
      "guardwhitespace": true
    }
  },
  {
    "id": "ean13",
    "name": "EAN-13",
    "example": "9520123456788",
    "category": "linear",
    "defaults": {
      "guardwhitespace": true
    }
  },
  {
    "id": "ean8",
    "name": "EAN-8",
    "example": "95200002",
    "category": "linear",
    "defaults": {
      "guardwhitespace": true
    }
  },
  {
    "id": "upca",
    "name": "UPC-A",
    "example": "012345000058",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "upce",
    "name": "UPC-E",
    "example": "01234558",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "isbn",
    "name": "ISBN",
    "example": "978-1-56581-231-4 90000",
    "category": "linear",
    "defaults": {
      "guardwhitespace": true
    }
  },
  {
    "id": "ismn",
    "name": "ISMN",
    "example": "979-0-2605-3211-3",
    "category": "linear",
    "defaults": {
      "guardwhitespace": true
    }
  },
  {
    "id": "issn",
    "name": "ISSN",
    "example": "0311-175X 00 17",
    "category": "linear",
    "defaults": {
      "guardwhitespace": true
    }
  },
  {
    "id": "mands",
    "name": "Marks & Spencer",
    "example": "0642118",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "code128",
    "name": "Code 128",
    "example": "Count01234567!",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "gs1-128",
    "name": "GS1-128",
    "example": "(01)09521234543213(3103)000123",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "ean14",
    "name": "EAN-14",
    "example": "(01) 0 952 8765 43210 8",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "sscc18",
    "name": "SSCC-18",
    "example": "(00) 0 9528765 432101234 6",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "code39",
    "name": "Code 39",
    "example": "THIS IS CODE 39",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "code39ext",
    "name": "Code 39 Extended",
    "example": "Code39 Ext!",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "code32",
    "name": "Italian Pharmacode",
    "example": "01234567",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "pzn",
    "name": "Pharmazentralnummer (PZN)",
    "example": "123456",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "code93",
    "name": "Code 93",
    "example": "THIS IS CODE 93",
    "category": "linear",
    "defaults": {
      "includecheck": true
    }
  },
  {
    "id": "code93ext",
    "name": "Code 93 Extended",
    "example": "Code93 Ext!",
    "category": "linear",
    "defaults": {
      "includecheck": true
    }
  },
  {
    "id": "interleaved2of5",
    "name": "Interleaved 2 of 5 (ITF)",
    "example": "2401234567",
    "category": "linear",
    "defaults": {
      "height": 12.5,
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "itf14",
    "name": "ITF-14",
    "example": "0 952 1234 54321 3",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "identcode",
    "name": "Deutsche Post Identcode",
    "example": "563102430313",
    "category": "postal",
    "defaults": {}
  },
  {
    "id": "leitcode",
    "name": "Deutsche Post Leitcode",
    "example": "21348075016401",
    "category": "postal",
    "defaults": {}
  },
  {
    "id": "databaromni",
    "name": "GS1 DataBar Omnidirectional",
    "example": "(01)09521234543213",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarstacked",
    "name": "GS1 DataBar Stacked",
    "example": "(01)09521234543213",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarstackedomni",
    "name": "GS1 DataBar Stacked Omnidirectional",
    "example": "(01)24012345678905",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databartruncated",
    "name": "GS1 DataBar Truncated",
    "example": "(01)09521234543213",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarlimited",
    "name": "GS1 DataBar Limited",
    "example": "(01)09521234543213",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarexpanded",
    "name": "GS1 DataBar Expanded",
    "example": "(01)09521234543213(3103)000123",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarexpandedstacked",
    "name": "GS1 DataBar Expanded Stacked",
    "example": "(01)09521234543213(3103)000123",
    "category": "gs1",
    "defaults": {
      "segments": 4
    }
  },
  {
    "id": "gs1northamericancoupon",
    "name": "GS1 North American Coupon",
    "example": "(8110)106141416543213500110000310123196000",
    "category": "gs1",
    "defaults": {
      "segments": 8
    }
  },
  {
    "id": "pharmacode",
    "name": "Pharmaceutical Binary Code",
    "example": "117480",
    "category": "linear",
    "defaults": {
      "showborder": true
    }
  },
  {
    "id": "pharmacode2",
    "name": "Two-track Pharmacode",
    "example": "117480",
    "category": "linear",
    "defaults": {
      "showborder": true
    }
  },
  {
    "id": "code2of5",
    "name": "Code 25",
    "example": "01234567",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "industrial2of5",
    "name": "Industrial 2 of 5",
    "example": "01234567",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "iata2of5",
    "name": "IATA 2 of 5",
    "example": "01234567",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "matrix2of5",
    "name": "Matrix 2 of 5",
    "example": "01234567",
    "category": "matrix",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "coop2of5",
    "name": "COOP 2 of 5",
    "example": "01234567",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "datalogic2of5",
    "name": "Datalogic 2 of 5",
    "example": "01234567",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "code11",
    "name": "Code 11",
    "example": "0123456789",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "bc412",
    "name": "BC412",
    "example": "BC412SEMI",
    "category": "linear",
    "defaults": {
      "semi": true,
      "includecheckintext": true
    }
  },
  {
    "id": "rationalizedCodabar",
    "name": "Codabar",
    "example": "A0123456789B",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "onecode",
    "name": "USPS Intelligent Mail",
    "example": "0123456709498765432101234567891",
    "category": "postal",
    "defaults": {}
  },
  {
    "id": "postnet",
    "name": "USPS POSTNET",
    "example": "01234",
    "category": "postal",
    "defaults": {
      "includecheckintext": true
    }
  },
  {
    "id": "planet",
    "name": "USPS PLANET",
    "example": "01234567890",
    "category": "postal",
    "defaults": {
      "includecheckintext": true
    }
  },
  {
    "id": "royalmail",
    "name": "Royal Mail 4 State Customer Code",
    "example": "LE28HS9Z",
    "category": "postal",
    "defaults": {}
  },
  {
    "id": "auspost",
    "name": "AusPost 4 State Customer Code",
    "example": "5956439111ABA 9",
    "category": "postal",
    "defaults": {
      "custinfoenc": "character"
    }
  },
  {
    "id": "kix",
    "name": "Royal Dutch TPG Post KIX",
    "example": "1231FZ13XHS",
    "category": "postal",
    "defaults": {}
  },
  {
    "id": "japanpost",
    "name": "Japan Post 4 State Customer Code",
    "example": "6540123789-A-K-Z",
    "category": "postal",
    "defaults": {
      "includecheckintext": true
    }
  },
  {
    "id": "msi",
    "name": "MSI Modified Plessey",
    "example": "0123456789",
    "category": "linear",
    "defaults": {
      "includecheck": true,
      "includecheckintext": true
    }
  },
  {
    "id": "plessey",
    "name": "Plessey UK",
    "example": "01234ABCD",
    "category": "linear",
    "defaults": {
      "includecheckintext": true
    }
  },
  {
    "id": "telepen",
    "name": "Telepen",
    "example": "ABCDEF",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "telepennumeric",
    "name": "Telepen Numeric",
    "example": "01234567",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "posicode",
    "name": "PosiCode",
    "example": "ABC123",
    "category": "linear",
    "defaults": {
      "version": "b",
      "inkspread": -0.5,
      "parsefnc": true
    }
  },
  {
    "id": "codablockf",
    "name": "Codablock F",
    "example": "CODABLOCK F 34567890123456789010040digit",
    "category": "matrix",
    "defaults": {
      "columns": 8
    }
  },
  {
    "id": "code16k",
    "name": "Code 16K",
    "example": "Abcd-1234567890-wxyZ",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "code49",
    "name": "Code 49",
    "example": "MULTIPLE ROWS IN CODE 49",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "channelcode",
    "name": "Channel Code",
    "example": "3493",
    "category": "linear",
    "defaults": {
      "height": 12.5
    }
  },
  {
    "id": "flattermarken",
    "name": "Flattermarken",
    "example": "11099",
    "category": "linear",
    "defaults": {
      "inkspread": -0.25,
      "showborder": true,
      "borderleft": 0,
      "borderright": 0
    }
  },
  {
    "id": "daft",
    "name": "Custom 4 state symbology",
    "example": "FATDAFTDAD",
    "category": "postal",
    "defaults": {}
  },
  {
    "id": "pdf417",
    "name": "PDF417",
    "example": "This is PDF417",
    "category": "matrix",
    "defaults": {
      "columns": 2
    }
  },
  {
    "id": "pdf417compact",
    "name": "Compact PDF417",
    "example": "This is compact PDF417",
    "category": "matrix",
    "defaults": {
      "columns": 2
    }
  },
  {
    "id": "micropdf417",
    "name": "MicroPDF417",
    "example": "MicroPDF417",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "datamatrix",
    "name": "Data Matrix",
    "example": "This is Data Matrix!",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "datamatrixrectangular",
    "name": "Data Matrix Rectangular",
    "example": "1234",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "datamatrixrectangularextension",
    "name": "Data Matrix Rectangular Extension",
    "example": "1234",
    "category": "matrix",
    "defaults": {
      "version": "8x96"
    }
  },
  {
    "id": "mailmark",
    "name": "Royal Mail Mailmark",
    "example": "JGB 012100123412345678AB19XY1A 0             www.xyz.com",
    "category": "postal",
    "defaults": {
      "type": 29
    }
  },
  {
    "id": "qrcode",
    "name": "QR Code",
    "example": "https://jacktools.net",
    "category": "matrix",
    "defaults": {
      "eclevel": "M"
    }
  },
  {
    "id": "microqrcode",
    "name": "Micro QR Code",
    "example": "1234",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "rectangularmicroqrcode",
    "name": "Rectangular Micro QR Code (rMQR)",
    "example": "1234",
    "category": "matrix",
    "defaults": {
      "version": "R17x139"
    }
  },
  {
    "id": "maxicode",
    "name": "MaxiCode",
    "example": "[)>^03001^02996152382802^029840^029001^0291Z00004951^029UPSN^02906X610^029159^0291234567^0291/1^029^029Y^029634 ALPHA DR^029PITTSBURGH^029PA^029^004",
    "category": "matrix",
    "defaults": {
      "mode": 2,
      "parse": true
    }
  },
  {
    "id": "azteccode",
    "name": "Aztec Code",
    "example": "This is Aztec Code",
    "category": "matrix",
    "defaults": {
      "format": "full"
    }
  },
  {
    "id": "azteccodecompact",
    "name": "Compact Aztec Code",
    "example": "1234",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "aztecrune",
    "name": "Aztec Runes",
    "example": "1",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "codeone",
    "name": "Code One",
    "example": "Code One",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "hanxin",
    "name": "Han Xin Code",
    "example": "This is Han Xin",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "dotcode",
    "name": "DotCode",
    "example": "This is DotCode",
    "category": "matrix",
    "defaults": {
      "inkspread": 0.16
    }
  },
  {
    "id": "ultracode",
    "name": "Ultracode",
    "example": "Awesome colours!",
    "category": "matrix",
    "defaults": {
      "eclevel": "EC2"
    }
  },
  {
    "id": "gs1-cc",
    "name": "GS1 Composite 2D Component",
    "example": "(01)09521234543213(3103)000123",
    "category": "gs1",
    "defaults": {
      "ccversion": "b",
      "cccolumns": 4
    }
  },
  {
    "id": "ean13composite",
    "name": "EAN-13 Composite",
    "example": "9520123456788|(99)1234-abcd",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "ean8composite",
    "name": "EAN-8 Composite",
    "example": "95200002|(21)A12345678",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "upcacomposite",
    "name": "UPC-A Composite",
    "example": "012345000058|(99)1234-abcd",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "upcecomposite",
    "name": "UPC-E Composite",
    "example": "01234558|(15)021231",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databaromnicomposite",
    "name": "GS1 DataBar Omnidirectional Composite",
    "example": "(01)09521234543213|(11)990102",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarstackedcomposite",
    "name": "GS1 DataBar Stacked Composite",
    "example": "(01)09521234543213|(17)010200",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarstackedomnicomposite",
    "name": "GS1 DataBar Stacked Omnidirectional Composite",
    "example": "(01)03612345678904|(11)990102",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databartruncatedcomposite",
    "name": "GS1 DataBar Truncated Composite",
    "example": "(01)09521234543213|(11)990102",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarlimitedcomposite",
    "name": "GS1 DataBar Limited Composite",
    "example": "(01)09521234543213|(21)abcdefghijklmnopqrst",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarexpandedcomposite",
    "name": "GS1 DataBar Expanded Composite",
    "example": "(01)09521234543213(3103)001234|(91)1A2B3C4D5E",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "databarexpandedstackedcomposite",
    "name": "GS1 DataBar Expanded Stacked Composite",
    "example": "(01)09521234543213(10)ABCDEF|(21)12345678",
    "category": "gs1",
    "defaults": {
      "segments": 4
    }
  },
  {
    "id": "gs1-128composite",
    "name": "GS1-128 Composite",
    "example": "(00)095287654321012346|(02)09521234543213(37)24(10)1234567ABCDEFG",
    "category": "gs1",
    "defaults": {
      "ccversion": "c"
    }
  },
  {
    "id": "d3aqr",
    "name": "D3 AQR (beta)",
    "example": "HTTPS://ID.GS1.ORG/01/09521234543213/22/ABC%2D123?99=XYZ-987",
    "category": "matrix",
    "defaults": {
      "category": 2842,
      "hostratio": 2
    }
  },
  {
    "id": "gs1datamatrix",
    "name": "GS1 Data Matrix",
    "example": "(01)09521234543213(17)120508(10)ABCD1234(410)9501101020917",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "gs1datamatrixrectangular",
    "name": "GS1 Data Matrix Rectangular",
    "example": "(01)09521234543213(17)120508(10)ABCD1234(410)9501101020917",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "gs1dldatamatrix",
    "name": "GS1 Digital Link Data Matrix",
    "example": "https://id.gs1.org/01/09521234543213/22/ABC%2D123?99=XYZ-987",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "gs1qrcode",
    "name": "GS1 QR Code",
    "example": "(01)09521234543213(8200)http://www.abc.net(10)ABCD1234(410)9501101020917",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "gs1dlqrcode",
    "name": "GS1 Digital Link QR Code",
    "example": "HTTPS://ID.GS1.ORG/01/09521234543213/22/ABC%2D123?99=XYZ-987",
    "category": "gs1",
    "defaults": {}
  },
  {
    "id": "gs1dotcode",
    "name": "GS1 DotCode",
    "example": "(235)5vBZIF%!<B;?oa%(01)09521234543213(8008)19052001",
    "category": "gs1",
    "defaults": {
      "rows": 16
    }
  },
  {
    "id": "hibccode39",
    "name": "HIBC Code 39",
    "example": "A999BJC5D6E71",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "hibccode128",
    "name": "HIBC Code 128",
    "example": "A999BJC5D6E71",
    "category": "linear",
    "defaults": {}
  },
  {
    "id": "hibcdatamatrix",
    "name": "HIBC Data Matrix",
    "example": "A999BJC5D6E71",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "hibcdatamatrixrectangular",
    "name": "HIBC Data Matrix Rectangular",
    "example": "A999BJC5D6E71",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "hibcpdf417",
    "name": "HIBC PDF417",
    "example": "A999BJC5D6E71",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "hibcmicropdf417",
    "name": "HIBC MicroPDF417",
    "example": "A999BJC5D6E71",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "hibcqrcode",
    "name": "HIBC QR Code",
    "example": "A999BJC5D6E71",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "hibccodablockf",
    "name": "HIBC Codablock F",
    "example": "A999BJC5D6E71",
    "category": "matrix",
    "defaults": {}
  },
  {
    "id": "hibcazteccode",
    "name": "HIBC Aztec Code",
    "example": "A999BJC5D6E71",
    "category": "matrix",
    "defaults": {}
  }
];
