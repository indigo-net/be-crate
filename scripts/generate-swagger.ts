/* eslint-disable @typescript-eslint/no-require-imports */
const { NestFactory } = require('@nestjs/core');
const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');
const { writeFileSync } = require('fs');
const { join } = require('path');

const { AppModule } = require('../src/app.module');

async function generate() {
  const app = await NestFactory.create(AppModule, { logger: false });
  try {
    const config = new DocumentBuilder()
      .setTitle('CRATE API')
      .setDescription('CRATE Backend API 명세')
      .setVersion('0.0.1')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    const outputPath = join(__dirname, '..', 'swagger-spec.json');
    writeFileSync(outputPath, JSON.stringify(document, null, 2));
    console.log(`Swagger spec generated: ${outputPath}`);
  } finally {
    await app.close();
  }
}

generate().catch((error) => {
  console.error('Swagger spec generation failed:', error);
  process.exit(1);
});
