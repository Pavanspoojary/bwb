/**
 * The full format catalog.
 *
 * Every extension in `CATALOG` is a format this product *recognises*: it can be
 * detected, labelled and matched to its family. Whether a recognised format can
 * actually be converted depends on the engines in `file-formats.ts`.
 *
 * Adding a format here is free. Adding a converter is not — so the catalog and
 * the engine lists are kept apart on purpose, and the UI tells the difference.
 */

export interface FormatFamily {
  label: string
  exts: string[]
}

export interface FormatGroup {
  id: string
  title: string
  blurb: string
  families: FormatFamily[]
}

type Row = [label: string, exts: string]

function group(id: string, title: string, blurb: string, rows: Row[]): FormatGroup {
  return {
    id,
    title,
    blurb,
    families: rows.map(([label, exts]) => ({
      label,
      exts: exts.toLowerCase().split(/\s+/).filter(Boolean),
    })),
  }
}

export const CATALOG: FormatGroup[] = [
  group('images', 'Images, graphics & photography', 'Bitmap, vector, HDR, layered and camera RAW files.', [
    ['Standard images', 'JPG JPEG JPE JFIF PNG BMP GIF TIFF TIF WEBP AVIF HEIC HEIF'],
    ['Modern image formats', 'JXL JP2 J2K J2C JPC JPX JPF JXR WDP HDP QOI BPG'],
    ['Animated images', 'GIF APNG MNG ANI AWEBP FLIF'],
    ['Vector graphics', 'SVG SVGZ EPS AI CDR CMX WMF EMF EMZ CGM SK SK1 VML ODG'],
    ['Icons and cursors', 'ICO ICNS CUR ANI XPM XBM'],
    ['Photo editing', 'PSD PSB XCF KRA ORA PSP PSPIMAGE PXD PDN CPT AFDESIGN AFPHOTO'],
    ['HDR images', 'HDR EXR RGBE PIC PFM XYZE'],
    ['Legacy images', 'AAI AVS BMP2 BMP3 FARBFELD FL32 GIF87 ICON ICN MTV PGX PHM PICON PTIF VIFF TGA ICB VDA VST PCX DCX PICT PCT SGI RGB RGBA RAS SUN IFF ILBM LBM CUT CEL ART WPG PCD RLE DIB'],
    ['Portable bitmap formats', 'PBM PGM PPM PNM PAM'],
    ['Game textures', 'DDS KTX KTX2 PVR ASTC PKM ETC VTF BLP TEX TXD TPL GNF XTX'],
    ['Specialized images', 'JBIG JBIG2 JBG JB2 JNG DCM FITS FTS MIFF MPC NITF NTF CIN DPX VICAR SIX SIXEL WBMP AVCI JNX JPS MPO OTB'],
    ['Design and UI', 'FIG SKETCH XD PENPOT'],
    ['Colour profiles and palettes', 'ICC ICM ASE ACO GPL ACT PAL RIFF JASC'],
  ]),
  group('raw', 'Camera RAW', 'Vendor RAW needs demosaicing — the place a browser is weakest.', [
    ['Canon', 'CRW CR2 CR3'],
    ['Nikon', 'NEF NRW'],
    ['Sony', 'ARW SRF SR2'],
    ['Fujifilm', 'RAF'],
    ['Panasonic', 'RW2'],
    ['Olympus / OM System', 'ORF'],
    ['Pentax', 'PEF PTX'],
    ['Leica', 'RWL DNG'],
    ['Kodak', 'DCR KDC K25 DCS'],
    ['Samsung', 'SRW'],
    ['Sigma', 'X3F X3I'],
    ['Hasselblad', '3FR FFF'],
    ['Phase One', 'IIQ CAP EIP'],
    ['Minolta', 'MRW'],
    ['Epson', 'ERF'],
    ['Mamiya', 'MEF MOS'],
    ['GoPro', 'GPR'],
    ['Generic RAW', 'BAY R3D PXN MDC RWZ'],
  ]),
  group('video', 'Video', 'Converted on your device with WebCodecs and FFmpeg WebAssembly.', [
    ['Common video', 'MP4 MOV AVI MKV WEBM WMV FLV M4V MPG MPEG'],
    ['MPEG formats', 'M1V M2V M2P MPE MPV MPV2 MPEG1 MPEG2 TS MTS M2TS M2T VOB EVO'],
    ['Mobile video', '3GP 3G2 3GPP 3GPP2 AMV MTV'],
    ['Professional video', 'MXF BRAW CRM ARI ARX DV DIF GXF Y4M'],
    ['Raw video streams', 'H264 H265 HEVC AVC AV1 IVF YUV VC1 VVC H266'],
    ['Legacy video', 'ASF RM RMVB QT F4V FLI FLC NSV NUT OGM OGV DAT VIV ROQ SMK BIK BK2 MVE PVA VMD MDEC'],
    ['Streaming manifests', 'M3U8 MPD ISM ISML F4M'],
    ['Video editing projects', 'PRPROJ AEP AEPX DRP DRA FCPXML FCP VEG KDENLIVE MLT OSP WFP EDL AAF OTIO OTIOZ'],
    ['360° and action-camera media', 'INSV LRV THM 360'],
  ]),
  group('audio', 'Audio & music', 'Converted on your device with WebCodecs and FFmpeg WebAssembly.', [
    ['Common audio', 'MP3 WAV AAC M4A M4B ADTS FLAC OGG OGA OPUS WMA AIFF AIF'],
    ['Lossless audio', 'ALAC APE WV TTA TAK SHN MLP'],
    ['Speech and voice', 'AMR AWB SPX GSM G722 G723 G726 VOC DSS DS2 ACT'],
    ['Raw audio', 'PCM RAW S16 S24 S32 F32 F64 ULAW ALAW'],
    ['Surround audio', 'AC3 EAC3 DTS DTSHD TRUEHD THD'],
    ['High-resolution audio', 'DSD DSF DFF WSD CAF RF64 BW64'],
    ['Other audio', 'AU SND MKA MPC MP2 MP1 MPGA MPA RA RAM RM AIFC AA3 OMA ATRAC XA ADX BRSTM HCA VAG VGM VGZ'],
    ['MIDI', 'MID KAR RMI XMI'],
    ['Tracker music', 'MOD XM S3M IT MTM STM ULT MED OKT 669 FAR AMF DBM DMF PTM AHX HVL'],
    ['Music production projects', 'FLP ALS AUP AUP3 RPP CWP CPR PTX PTF SNG LOGICX BAND MMP MMPZ BWPROJECT'],
    ['Music notation', 'MUSICXML MXL MSCZ MSCX SIB MUS MUSX ABC LY GP GP3 GP4 GP5 GPX GTP CAP'],
    ['Sound banks and samples', 'SF2 SF3 SFZ DLS NKI NKM NKS EXS AKP SXT'],
    ['Audio playlists', 'M3U M3U8 PLS XSPF ASX WPL CUE AIMPPL4 FPL'],
    ['Audiobooks', 'M4B M4P AA AAX AAXC'],
  ]),
  group('documents', 'Documents & PDFs', 'Text extraction, Markdown and HTML rebuilds, PDF rendering.', [
    ['Microsoft Word', 'DOC DOCX DOCM DOT DOTX DOTM'],
    ['OpenDocument', 'ODT OTT ODM OTH SXW STW SDW'],
    ['General documents', 'PDF RTF TXT TEXT WPS WPD WPT ABW ZABW AW LWP SAM'],
    ['Apple documents', 'PAGES'],
    ['Korean documents', 'HWP HWPX HWT'],
    ['Publishing', 'PUB INDD IDML INX QXD QXP SLA AFPUB PMD MIF FM'],
    ['Page description', 'PS EPS EPSF XPS OXPS PCL PRN SPL DVI XDV AFP'],
    ['PDF-related formats', 'FDF XFDF PDX'],
    ['Legacy documents', 'WRI WDB MCW CWK WSD UOF UOT 602 PWI'],
  ]),
  group('spreadsheets', 'Spreadsheets', 'Rows and columns into CSV, JSON or a cleaned table.', [
    ['Microsoft Excel', 'XLS XLSX XLSM XLSB XLT XLTX XLTM XLA XLAM XLW'],
    ['OpenDocument', 'ODS OTS SXC STC SDC'],
    ['Apple spreadsheets', 'NUMBERS'],
    ['Delimited data', 'CSV TSV TAB PSV DSV'],
    ['Legacy spreadsheets', 'WK1 WK2 WK3 WK4 WKS WQ1 WQ2 WB1 WB2 WB3 QPW 123 SLK DIF'],
    ['Other spreadsheets', 'FODS GNUMERIC ET ETT UOS XLR'],
  ]),
  group('presentations', 'Presentations', 'Slide text and speaker notes, extracted locally.', [
    ['Microsoft PowerPoint', 'PPT PPTX PPTM PPS PPSX PPSM POT POTX POTM PPA PPAM'],
    ['OpenDocument', 'ODP OTP SXI STI SDP FODP'],
    ['Apple presentations', 'KEY'],
    ['Other presentations', 'DPS DPT UOP SHW PRZ PEZ'],
  ]),
  group('ebooks', 'E-books, comics & reading', 'EPUB is a ZIP of XHTML — so text, Markdown and HTML are reachable.', [
    ['E-books', 'EPUB MOBI AZW AZW3 AZW4 KFX FB2'],
    ['Legacy e-books', 'LIT LRF LRX PDB PRC PML PMLZ RB TCR SNB UMD IMP'],
    ['Comics and manga', 'CBZ CBR CB7 CBT CBA CBW'],
    ['Digital books', 'DJVU DJV CHM LRS OPF'],
    ['Metadata and fulfilment', 'NCX APNX MBP ACSM'],
  ]),
  group('archives', 'Archives & compression', 'Unpack, list and repack. Split and encoded archives stay catalogued.', [
    ['Common archives', 'ZIP RAR 7Z TAR'],
    ['Compressed files', 'GZ GZIP BZ BZ2 XZ Z ZST LZ LZMA LZO LZ4 SZ BR'],
    ['Compressed archives', 'TAR.GZ TGZ TAR.BZ2 TBZ TBZ2 TAR.XZ TXZ TAR.ZST TZST TAR.LZ TAZ TLZ'],
    ['Legacy archives', 'ARJ ARC ACE LHA LZH ZOO ALZ EGG SIT SITX SEA HA HAP PAK SQX'],
    ['System archives', 'CAB WIM SWM ESD CPIO AR LIB'],
    ['Application packages', 'JAR WAR EAR APK APKS XAPK AAB IPA MSIX MSIXBUNDLE APPX APPXBUNDLE VSIX'],
    ['Linux packages', 'DEB RPM PKG SNAP FLATPAK FLATPAKREF'],
    ['Split archives', '001 002 R00 R01 Z01 Z02'],
    ['Encoded archives', 'HQX BIN UUE UU XXE B64 MIME MIM'],
    ['Backup archives', 'BAK BKF TIB TIBX QBB QBM'],
  ]),
  group('data', 'Text, markup & structured data', 'Parse, validate and re-serialise data without a server.', [
    ['Plain text', 'TXT TEXT ASC ANSI UTF8 LOG'],
    ['Markdown', 'MD MARKDOWN MDOWN MKD MDX RMD QMD'],
    ['Markup', 'HTML HTM XHTML XML XSL XSLT XSD DTD SGML SGM'],
    ['Structured data', 'JSON JSONL NDJSON JSON5 JSONC YAML YML TOML HJSON'],
    ['Configuration', 'INI CFG CONF CONFIG PROPERTIES PROPS ENV CNF INF REG'],
    ['Technical writing', 'TEX LATEX LTX RST REST ADOC ASCIIDOC ORG TEXTILE CREOLE WIKI TYP MAN MDOC ROFF TROFF'],
    ['Documentation', 'DOCBOOK DBK DITA DITAMAP TEI TEXI OPML'],
    ['Localization', 'PO POT MO XLIFF XLF TMX TBX QM RESX STRINGS'],
    ['Binary serialization', 'BSON CBOR MSGPACK MPACK AVRO PROTO PB CAPNP FBS UBJSON'],
    ['Semantic web', 'RDF TTL N3 NT NQ TRIG TRIX OWL JSONLD RDFXML'],
    ['Notebook formats', 'IPYNB DIB ZPLN'],
  ]),
  group('subtitles', 'Subtitles, captions & transcripts', 'Timing-preserving conversion between caption formats.', [
    ['Common subtitles', 'SRT VTT ASS SSA SUB IDX'],
    ['Broadcast captions', 'SCC MCC STL CAP SMI SAMI TTML DFXP IMSC'],
    ['Other subtitles', 'SBV USF LRC SUP RT JSS AQT MPL PSB'],
    ['Transcripts and annotations', 'TRS EAF CHA CTM RTTM TEXTGRID'],
  ]),
  group('fonts', 'Fonts & typography', 'Inspect, subset and re-wrap. Conversion needs binary font tooling.', [
    ['Common fonts', 'TTF OTF WOFF WOFF2'],
    ['Font collections', 'TTC OTC'],
    ['Legacy fonts', 'EOT FON FNT PFA PFB PFM AFM BDF PCF SNF T42 DFONT'],
    ['Font development', 'SFD UFO UFOZ GLYPHS GLYPHSPACKAGE VFB VFC TTX'],
    ['Other font formats', 'CFF CID PFR PSF PK GF TFM VF FEA'],
  ]),
  group('models3d', '3D models & animation', 'Mesh interchange (OBJ, STL, PLY) runs locally.', [
    ['Common 3D models', 'OBJ FBX STL GLTF GLB PLY DAE 3DS'],
    ['3D software', 'BLEND MAX MA MB C4D HIP HIPLC HIPNC LWO LWS LXO ZTL ZPR'],
    ['Universal scene description', 'USD USDA USDC USDZ'],
    ['Animation', 'ABC BVH AMC ASF MDD PC2'],
    ['Materials', 'MTL MDL MTLX SBS SBSAR'],
    ['Legacy 3D models', 'X WRL VRML X3D X3DB X3DV OFF NFF COB SCN AC AC3D'],
    ['Game models', 'MD2 MD3 MD5MESH MD5ANIM MDL SMD DMX PMD PMX IQM MESH OGEX VOX'],
    ['Other 3D assets', 'AMF 3MF U3D PRC CTM DRC XGL ZGL B3D MS3D ASE LXF LDR MPD'],
  ]),
  group('cad', 'CAD, CAM, architecture & engineering', 'Parasolid and BREP kernels are desktop software; we detect and label them.', [
    ['AutoCAD', 'DWG DXF DWT DWS DWF DWFX'],
    ['Standard CAD', 'STEP STP STE IGES IGS SAT SAB JT X_T X_B XMT_TXT XMT_BIN'],
    ['SolidWorks', 'SLDPRT SLDASM SLDDRW'],
    ['Autodesk Inventor', 'IPT IAM IDW IPN'],
    ['CATIA', 'CATPART CATPRODUCT CATDRAWING CATSHAPE CGR MODEL'],
    ['Siemens NX / Creo', 'PRT ASM DRW NEU PAR PSM'],
    ['FreeCAD', 'FCSTD FCSTD1'],
    ['Fusion', 'F3D F3Z'],
    ['Rhino', '3DM 3DMBACK'],
    ['SketchUp', 'SKP SKB'],
    ['Revit', 'RVT RFA RTE RFT'],
    ['BIM', 'IFC IFCXML IFCZIP BCF BCFZIP'],
    ['Architecture', 'PLN PLA GSM VWX DGN NWD NWF NWC'],
    ['CAM and CNC', 'NC CNC TAP GCODE NGC CL APT'],
    ['Other engineering formats', 'BREP BRD SCAD SCDOC SCDOCX PSMODEL SIM MSH MED INP BDF UNV F06 OP2'],
  ]),
  group('printing', '3D printing & slicing', 'G-code inspection; slicing belongs to a slicer.', [
    ['Printable models', 'STL OBJ 3MF AMF'],
    ['Printer instructions', 'GCODE GCO GC BGCODE X3G S3G'],
    ['Resin printers', 'CTB CBDDLP PHOTON PHOTONS PWMO PWMX PWS SL1 SL1S CXDLP GOO'],
    ['Slicer projects', 'FFF FACTORY CURAPROFILE CURAPROJECT'],
    ['Specialized formats', 'GX G UFP SLC CLI'],
  ]),
  group('gis', 'GIS, maps & geospatial', 'Vector map data converts; raster and LiDAR stay catalogued.', [
    ['Geospatial vectors', 'SHP SHX DBF PRJ GPKG GEOJSON TOPOJSON KML KMZ GML FGB'],
    ['GPS and navigation', 'GPX TCX FIT NMEA LOC IGC RTE WPT TRK OSM'],
    ['Raster maps', 'GEOTIFF ECW SID IMG BIL BIP BSQ DEM DTED HGT SRTM'],
    ['Map databases', 'MBTILES PMTILES MVT GDB GDBTABLE GDBTABLX SQLITE'],
    ['MapInfo', 'TAB ID MIF MID'],
    ['Point clouds and LiDAR', 'LAS LAZ E57 PCD XYZ PTS PTX RCP RCS COPC'],
    ['Satellite imagery', 'SAFE HDF HDF5 NC GRIB GRIB2'],
    ['GIS projects', 'QGS QGZ APRX MXD MPK MPKX LYR LYRX SLD'],
    ['Surveying and terrain', 'TIN LANDXML DTM DSM DLG ADF GSB'],
  ]),
  group('databases', 'Databases, analytics & big data', 'Extract tables and dumps; query engines are out of scope.', [
    ['SQL databases', 'SQL SQLITE SQLITE3 DB DB3 SQLITE2 S3DB'],
    ['Microsoft Access', 'MDB ACCDB ACCDE ACCDR ACCDT MDE'],
    ['Database engines', 'MDF NDF LDF FDB IB MYD MYI IBD FRM DBT FPT'],
    ['Database dumps', 'DUMP SQLITEDB'],
    ['NoSQL and storage', 'BSON RDB AOF SST LDB'],
    ['Big data', 'PARQUET AVRO ORC ARROW FEATHER IPC'],
    ['Analytical databases', 'DUCKDB HYPER TDE'],
    ['Statistical analysis', 'SAV ZSAV POR DTA SAS7BDAT SAS7BCAT XPT RDATA RDA RDS MTP MTW JMP'],
    ['Business intelligence', 'PBIX PBIT PBIP TWB TWBX TDS TDSX QVW QVF QVD'],
    ['Database design', 'MWB DBML DBS ERD'],
  ]),
  group('ml', 'AI, machine learning & data science', 'Inspect tensors and metadata — never unpickle untrusted files.', [
    ['PyTorch', 'PT PTH PTL PTE'],
    ['TensorFlow and Keras', 'PBTXT TFLITE H5 KERAS CKPT'],
    ['Model interoperability', 'ONNX MNN MLIR TOSA'],
    ['LLM weights', 'GGUF GGML GGMF GGJT SAFETENSORS'],
    ['Apple Core ML', 'MLMODEL MLPACKAGE MLMODELC'],
    ['Inference engines', 'ENGINE PLAN PARAM DLC OM RKNN'],
    ['Serialized ML models', 'PKL PICKLE JOBLIB CBM UBJ PMML'],
    ['NumPy and arrays', 'NPY NPZ ZARR N5'],
    ['Dataset annotations', 'TFRECORD RECORDIO REC'],
    ['Tokenizers and vocabularies', 'TOKENIZER MODEL VOCAB'],
  ]),
  group('science', 'Scientific & mathematical', 'Datasets, arrays and equation documents.', [
    ['MATLAB', 'MAT M MLX FIG MDL SLX'],
    ['Mathematica', 'NB WLS WL WXF MX'],
    ['Scientific datasets', 'HDF HDF4 HDF5 HE5 NC NC4 CDF CDF5'],
    ['Weather and climate', 'GRB BUFR'],
    ['Astronomy', 'FIT VOT VOTABLE SDF ASDF XISF'],
    ['Numerical arrays', 'MTX HB MM'],
    ['Scientific visualization', 'VTK VTP VTU VTI VTS VTR VTM PVD XDMF XMF'],
    ['Equation and math documents', 'MATHML MML OMML EQN'],
    ['Laboratory data', 'SPC JDX DX OPUS WDF TDMS LVM'],
    ['Simulation', 'CGNS EXO E EX2 CASE OUT'],
  ]),
  group('medical', 'Medical, healthcare & neuroscience', 'Conversion can drop diagnostic metadata — keep files local.', [
    ['Medical imaging', 'DCM DICOM IMA NII MHA MHD NRRD NHDR MNC'],
    ['Neuroimaging', 'MGZ MGH GII BRIK HEAD'],
    ['Pathology slides', 'SVS NDPI MRXS SCN VMS VMU BIF SVSLIDE'],
    ['EEG and physiological data', 'EDF BDF GDF SET FDT VHDR VMRK EEG CNT FIF XDF'],
    ['Medical records', 'HL7 FHIR CDA CCDA'],
    ['Dental imaging and models', 'DENTALPROJECT'],
  ]),
  group('bio', 'Biology, genomics & chemistry', 'Sequence, alignment and structure text formats.', [
    ['DNA and protein sequences', 'FASTA FA FNA FAA FAS FASTQ FQ'],
    ['Genomic alignments', 'SAM BAM CRAM PAF MAF AXT'],
    ['Genetic variants', 'VCF BCF GVCF'],
    ['Genome annotation', 'GFF GFF3 GTF BED BEDGRAPH BIGBED BIGWIG WIG'],
    ['Sequence databases', 'GB GBK GBFF EMBL GCG SWISS PIR'],
    ['Phylogenetics', 'NWK NEWICK NEX NEXUS PHY PHYLIP TRE TREE'],
    ['Molecular structures', 'MOL MOL2 SDF PDB PDBQT CIF MMCIF CML SMI SMILES INCHI CDX CDXML'],
    ['Molecular dynamics', 'DCD XTC TRR GRO TOP ITP PSF PRMTOP MDCRD TPR'],
    ['Chemical reactions', 'RXN RSMI'],
    ['Proteomics', 'MZML MZXML MZDATA MGF PEPXML PROTXML MZID MZTAB'],
    ['Single-cell research', 'H5AD LOOM'],
    ['Flow cytometry', 'FCS LMD'],
  ]),
  group('pcb', 'Electronics, PCB & hardware', 'Fabrication output is text — inspect it; design files need their EDA tool.', [
    ['Gerber PCB formats', 'GBR GER GTL GBL GTS GBS GTO GBO GTP GBP GKO GM1 GM2'],
    ['PCB drilling', 'DRL XLN EXC'],
    ['KiCad', 'KICAD_PCB KICAD_SCH KICAD_PRO KICAD_MOD KICAD_SYM SCH BRD'],
    ['Autodesk Eagle', 'LBR'],
    ['Altium Designer', 'PCBDOC SCHDOC PRJPCB PCBLIB SCHLIB INTLIB'],
    ['Other PCB formats', 'PADS PCB SES DSN'],
    ['Manufacturing exchange', 'IPC IPC356'],
    ['Circuit simulation', 'CIR NET SP SPI SPICE RAW'],
    ['Hardware description', 'V SV SVH VHD VHDL VHO VQM EDIF'],
    ['FPGA and firmware', 'BIT MCS RBF SOF POF JED HEX'],
    ['Waveforms', 'VCD FST FSDB WLF'],
  ]),
  group('disk', 'Disk images, VMs & containers', 'Inspect partition and image metadata locally.', [
    ['Optical disk images', 'ISO NRG MDS CCD CDI UIF ISZ DAA'],
    ['Apple disk images', 'DMG SPARSEIMAGE SPARSEBUNDLE'],
    ['Virtual hard disks', 'VHD VHDX VMDK VDI QCOW QCOW2 QED VPC'],
    ['Virtual appliances', 'OVA OVF'],
    ['VM configurations', 'VMX VMC VBOX'],
    ['VM snapshots', 'VMSN VMSS VMSD VMEM'],
    ['Filesystem images', 'DD EXT2 EXT3 EXT4 SQUASHFS CRAMFS'],
    ['Forensic disk images', 'E01 EX01 AFF AFF4 AD1 L01 S01'],
    ['Container images', 'SIF SIMG OCI'],
    ['Legacy floppy images', 'DSK IMD TD0 HFE SCP ADF D64 D81'],
  ]),
  group('email', 'Email, contacts & calendars', 'Mail and calendar text formats convert cleanly.', [
    ['Email messages', 'EML EMLX MSG'],
    ['Mailbox archives', 'MBOX MBX PST OST OLM DBX MBS NSF'],
    ['Email templates', 'OFT'],
    ['Contacts', 'VCF VCARD LDIF WAB CONTACT'],
    ['Calendars', 'ICS ICAL IFB VCS'],
    ['Outlook configuration', 'NK2 PAB'],
  ]),
  group('diagrams', 'Diagrams, mind maps & projects', 'Graph sources and outlines re-emit as text.', [
    ['Microsoft Visio', 'VSD VSDX VSDM VSS VSSX VST VSTX VDX VSX VTX'],
    ['Diagrams', 'DRAWIO DIA GRAPHML GML DOT GV DGML GEXF'],
    ['Diagram markup', 'MMD MERMAID PUML PLANTUML D2 BPMN UML XMI'],
    ['Mind maps', 'MM MMAP XMIND MIND MINDNODE MUP'],
    ['Project management', 'MPP MPT MPX XER PMXML GAN POD MPPX'],
    ['Wireframing', 'BMPR RP RPPRJ UXF'],
    ['Enterprise architecture', 'ARCHIMATE EA EAP EAPX QEA QEAX'],
  ]),
  group('games', 'Gaming & emulator formats', 'ROMs and save states, catalogued for identification.', [
    ['Game ROMs', 'NES UNF UNIF SNES SFC SMC GB GBC GBA NDS 3DS CIA N64 Z64 V64'],
    ['Other console formats', 'SMS GG GEN SMD 32X PCE A26 A52 A78 NGP WS WSC VB'],
    ['Console disk images', 'CHD CSO RVZ WBFS WIA GCZ GCM PBP XISO NSP XCI'],
    ['Game archives', 'PK3 PK4 PK7 VPK BSA BA2 BIG RPF MPQ CASC UTOC UCAS'],
    ['Unity', 'UNITY UNITYPACKAGE ASSET ASSETS PREFAB BUNDLE'],
    ['Unreal Engine', 'UASSET UMAP UEXP UBULK UPROJECT UPLUGIN'],
    ['Godot', 'TSCN TRES SCN RES PCK GODOT'],
    ['Minecraft', 'MCA MCR MCDAT NBT SCHEMATIC SCHEM LITEMATIC MCWORLD MCPACK MCADDON MCTEMPLATE'],
    ['Game levels', 'BSP VMF MAP RMF JMF'],
    ['Save files', 'SAV SAVE SVE SRM STATE GCI PSV PS2 MCR VMP'],
    ['Modding and patches', 'IPS IPS32 BPS UPS XDELTA VCDIFF PPF'],
  ]),
  group('code', 'Programming & source code', 'Format, minify, highlight and document — not blind rewriting.', [
    ['Python', 'PY PYW PYI PYC PYX PXD'],
    ['JavaScript', 'JS MJS CJS JSX'],
    ['TypeScript', 'TS TSX MTS CTS'],
    ['C and C++', 'C H CPP CXX CC HPP HXX HH INL IXX'],
    ['C# and .NET', 'CS CSX VB FS FSX FSI'],
    ['Java and Kotlin', 'JAVA CLASS KT KTS'],
    ['Swift and Objective-C', 'SWIFT MM'],
    ['Rust and Go', 'RS GO'],
    ['Ruby', 'RB ERB RAKE'],
    ['PHP', 'PHP PHP3 PHP4 PHP5 PHTML'],
    ['Dart', 'DART'],
    ['Lua', 'LUA LUAC'],
    ['R and Julia', 'R JL'],
    ['Shell scripting', 'SH BASH ZSH FISH KSH CSH BAT CMD PS1 PSM1 PSD1'],
    ['Assembly', 'ASM S NASM MASM INC'],
    ['Functional languages', 'HS LHS ML MLI SML CLJ CLJS CLJC EX EXS ERL HRL EL LISP SCM RKT'],
    ['Other languages', 'COB CBL F F90 F95 F03 FOR PAS PP DPR ADA ADB ADS PL PM PRO TCL NIM ZIG CR'],
    ['Blockchain languages', 'SOL VY MOVE CAIRO'],
    ['Stylesheets', 'CSS SCSS SASS LESS STYL'],
    ['Web frameworks', 'VUE SVELTE ASTRO JSP ASP ASPX CSHTML RAZOR TWIG EJS HBS MUSTACHE JINJA J2'],
    ['Shaders', 'GLSL HLSL WGSL VERT FRAG SPV COMPUTE METAL SHADER'],
    ['API definitions', 'GRAPHQL GQL RAML WSDL WADL OPENAPI'],
    ['Build configuration', 'GRADLE BAZEL BZL CMAKE NINJA MAKE GYP MESON LOCK'],
    ['Development projects', 'SLN CSPROJ VBPROJ FSPROJ VCXPROJ XCODEPROJ XCWORKSPACE IML'],
  ]),
  group('binaries', 'Executables, applications & binaries', 'Identification and hashing only: an EXE is not an APK.', [
    ['Windows executables', 'EXE COM DLL SYS OCX SCR CPL'],
    ['Linux executables', 'ELF SO OUT'],
    ['macOS binaries', 'APP DYLIB BUNDLE KEXT'],
    ['Installers', 'MSI MSP MST MPKG APPIMAGE'],
    ['Compiled objects', 'O LO'],
    ['Virtual machine bytecode', 'DEX ODEX VDEX WASM WAT CIL'],
    ['Debugging symbols', 'PDB DSYM DWO DWARF'],
    ['Firmware', 'ROM UF2 SREC S19 S28 S37 MOT DFU FD'],
    ['Browser extensions', 'CRX XPI'],
    ['Programming packages', 'WHL EGG NUPKG GEM CRATE'],
  ]),
]

/** Case-insensitive extension → catalog location. */
const INDEX = new Map<string, { group: FormatGroup; family: FormatFamily }>()
for (const entry of CATALOG) {
  for (const family of entry.families) {
    for (const ext of family.exts) {
      if (!INDEX.has(ext)) INDEX.set(ext, { group: entry, family })
    }
  }
}

export function catalogEntry(ext: string) {
  return INDEX.get(ext.toLowerCase())
}

export const CATALOG_EXTENSION_COUNT = INDEX.size
export const CATALOG_GROUP_EXTENSIONS = CATALOG.map((entry) => ({
  id: entry.id,
  title: entry.title,
  count: new Set(entry.families.flatMap((family) => family.exts)).size,
}))
