import * as XLSX from 'xlsx';
import { PrismaClient } from '@prisma/client';
import * as path from 'path';

const prisma = new PrismaClient();

async function importLocations() {
  try {
    console.log('📊 Iniciando importación de localidades...\n');
    
    // Leer el archivo Excel
    const filePath = path.join(__dirname, 'data/Localidades.xlsx');
    console.log(`📁 Leyendo archivo: ${filePath}`);
    
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convertir a JSON
    const data = XLSX.utils.sheet_to_json(worksheet);
    
    console.log(`📋 Encontradas ${data.length} localidades en el Excel\n`);
    
    let imported = 0;
    let skipped = 0;
    let errors = 0;
    
    for (const row of data as any[]) {
      try {
        // Ajustar según las columnas de tu Excel
        // Posibles nombres de columnas: Tipo, tipo, TIPO, Type, etc.
        const name = row['Nombre'] || row['nombre'] || row['NOMBRE'] || row['Name'] || row['name'];
        const type = (row['Tipo'] || row['tipo'] || row['TIPO'] || row['Type'] || row['type'] || 'ZONA').toString().toUpperCase();
        const description = row['Descripcion'] || row['descripcion'] || row['DESCRIPCION'] || row['Description'] || row['description'] || '';
        
        if (!name) {
          console.warn(`⚠️  Fila sin nombre, saltando...`);
          skipped++;
          continue;
        }
        
        // Verificar si ya existe
        const existing = await prisma.location.findUnique({
          where: { name: name.toString().trim() }
        });
        
        if (existing) {
          console.log(`ℹ️  "${name}" ya existe, saltando...`);
          skipped++;
          continue;
        }
        
        // Crear la ubicación
        await prisma.location.create({
          data: {
            name: name.toString().trim(),
            type: type === 'PROVINCIA' ? 'PROVINCIA' : 'ZONA',
            description: description ? description.toString().trim() : null,
            isActive: true
          }
        });
        
        imported++;
        console.log(`✅ Importada: ${name} (${type})`);
        
      } catch (error) {
        console.error(`❌ Error al importar fila:`, error);
        errors++;
      }
    }
    
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 RESUMEN DE IMPORTACIÓN');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`   ✅ Importadas: ${imported}`);
    console.log(`   ⏭️  Saltadas (ya existían): ${skipped}`);
    console.log(`   ❌ Errores: ${errors}`);
    console.log(`   📋 Total procesadas: ${data.length}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    if (imported > 0) {
      console.log('🎉 ¡Importación completada exitosamente!');
    } else if (skipped > 0 && errors === 0) {
      console.log('ℹ️  Todas las localidades ya existían en la base de datos.');
    }
    
  } catch (error) {
    console.error('❌ Error fatal en la importación:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar
importLocations();
