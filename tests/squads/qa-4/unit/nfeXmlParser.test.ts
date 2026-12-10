import { describe, expect, it } from 'vitest';
import { parseNfeXmlToIngredients } from '@/src/utils/nfeXmlParser';

const SAMPLE_NFE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe26261200000000000100550010001458901000000019" versao="4.00">
      <ide>
        <nNF>145890</nNF>
        <dhEmi>2026-12-07T08:30:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>12345678000199</CNPJ>
        <xNome>FRIGORIFICO BOI BOM LTDA</xNome>
        <xFant>Boi Bom Carnes</xFant>
      </emit>
      <det nItem="1">
        <prod>
          <xProd>COXAO MOLE BOVINO RESFRIADO</xProd>
          <uCom>KG</uCom>
          <qCom>40.0000</qCom>
          <vUnCom>34.9000</vUnCom>
          <vProd>1396.00</vProd>
          <rastro>
            <nLote>LOTE-SECUNDARIO</nLote>
            <qLote>25.000</qLote>
            <dVal>2027-01-15</dVal>
          </rastro>
          <rastro>
            <nLote>LOTE-PRIORITARIO</nLote>
            <qLote>15.000</qLote>
            <dVal>2026-12-18</dVal>
          </rastro>
        </prod>
      </det>
      <det nItem="2">
        <prod>
          <xProd>MARMITEX ALUMINIO 750ML C/100</xProd>
          <uCom>CX</uCom>
          <qCom>10.0000</qCom>
          <vUnCom>42.5000</vUnCom>
          <vProd>425.00</vProd>
        </prod>
      </det>
    </infNFe>
  </NFe>
</nfeProc>`;

describe('nfeXmlParser — Importação de XML SEFAZ e Rastreabilidade PVPS', () => {
  it('extrai cabeçalho, fornecedor, itens e ordena múltiplos lotes <rastro> por validade (PVPS)', () => {
    const result = parseNfeXmlToIngredients(SAMPLE_NFE_XML);

    expect(result.warnings).toHaveLength(0);
    expect(result.invoiceNumber).toBe('145890');
    expect(result.supplierName).toBe('Boi Bom Carnes');
    expect(result.supplierCnpj).toBe('12345678000199');
    expect(result.issueDate).toBe('2026-12-07');
    expect(result.items).toHaveLength(2);

    const carne = result.items[0];
    expect(carne.category).toBe('carnes');
    expect(carne.itemType).toBe('alimento');
    expect(carne.unit).toBe('kg');
    expect(carne.currentStock).toBe(40);
    expect(carne.unitCost).toBe(34.9);
    expect(carne.batches).toHaveLength(2);
    expect(carne.batches?.[0].lotNumber).toBe('LOTE-PRIORITARIO');
    expect(carne.expirationDate).toBe('2026-12-18');
    expect(carne.lotNumber).toContain('LOTE-PRIORITARIO');

    const descartavel = result.items[1];
    expect(descartavel.category).toBe('descartaveis');
    expect(descartavel.itemType).toBe('descartavel');
    expect(descartavel.unit).toBe('cx');
  });

  it('retorna warning e lista vazia quando o XML está malformado ou vazio', () => {
    const malformed = parseNfeXmlToIngredients('<nfeProc><unclosed>');
    expect(malformed.items).toHaveLength(0);
    expect(malformed.warnings.length).toBeGreaterThan(0);

    const emptyStr = parseNfeXmlToIngredients('');
    expect(emptyStr.items).toHaveLength(0);
    expect(emptyStr.warnings.length).toBeGreaterThan(0);
  });

  it('ignora itens com quantidade zerada e emite alerta específico', () => {
    const zeroQtyXml = `<?xml version="1.0" encoding="UTF-8"?>
      <NFe><infNFe><ide><nNF>99</nNF></ide><emit><xNome>Teste</xNome></emit>
        <det nItem="1"><prod><xProd>SAL REFINADO</xProd><uCom>KG</uCom><qCom>0</qCom><vUnCom>2.50</vUnCom></prod></det>
      </infNFe></NFe>`;

    const result = parseNfeXmlToIngredients(zeroQtyXml);
    expect(result.items).toHaveLength(0);
    expect(result.warnings.some((w) => w.includes('SAL REFINADO'))).toBe(true);
  });
});
