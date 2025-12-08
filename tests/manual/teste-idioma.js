// =================================================================
// TESTE MANUAL: ALTERAÇÃO DE IDIOMA (i18n)
// =================================================================

/**
 * Script para testar a funcionalidade de alteração de idioma
 * Execute no Console do Navegador (F12)
 */

(async () => {
    console.log('🌐 === TESTE DE ALTERAÇÃO DE IDIOMA ===\n');
    
    try {
        // Importa módulo i18n
        const { i18n, t, formatNumberByLocale, formatDateByLocale } = await import('../../js/utils/i18n.js');
        
        console.log('✅ Módulo i18n carregado com sucesso\n');
        
        // ==========================================
        // TESTE 1: Verificar Idioma Padrão
        // ==========================================
        console.log('📋 TESTE 1: Verificar Idioma Padrão');
        const localeAtual = i18n.getLocale();
        console.log(`   Idioma atual: ${localeAtual}`);
        console.log(`   ✅ Esperado: 'pt-BR'`);
        console.log(`   ${localeAtual === 'pt-BR' ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 2: Traduções em Português
        // ==========================================
        console.log('📋 TESTE 2: Traduções em Português');
        i18n.setLocale('pt-BR');
        const traducoesPT = {
            save: i18n.t('common.save'),
            cancel: i18n.t('common.cancel'),
            delete: i18n.t('common.delete'),
            sprintCreate: i18n.t('sprint.create'),
            taskCreate: i18n.t('task.create')
        };
        console.log('   Traduções:', traducoesPT);
        console.log(`   ✅ Esperado: { save: 'Salvar', cancel: 'Cancelar', delete: 'Excluir', ... }`);
        const ptCorreto = traducoesPT.save === 'Salvar' && traducoesPT.cancel === 'Cancelar';
        console.log(`   ${ptCorreto ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 3: Mudar para Inglês
        // ==========================================
        console.log('📋 TESTE 3: Mudar para Inglês');
        i18n.setLocale('en-US');
        const novoLocale = i18n.getLocale();
        console.log(`   Idioma após mudança: ${novoLocale}`);
        console.log(`   ✅ Esperado: 'en-US'`);
        console.log(`   ${novoLocale === 'en-US' ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 4: Traduções em Inglês
        // ==========================================
        console.log('📋 TESTE 4: Traduções em Inglês');
        const traducoesEN = {
            save: i18n.t('common.save'),
            cancel: i18n.t('common.cancel'),
            delete: i18n.t('common.delete'),
            sprintCreate: i18n.t('sprint.create'),
            taskCreate: i18n.t('task.create')
        };
        console.log('   Traduções:', traducoesEN);
        console.log(`   ✅ Esperado: { save: 'Save', cancel: 'Cancel', delete: 'Delete', ... }`);
        const enCorreto = traducoesEN.save === 'Save' && traducoesEN.cancel === 'Cancel';
        console.log(`   ${enCorreto ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 5: Persistência no localStorage
        // ==========================================
        console.log('📋 TESTE 5: Persistência no localStorage');
        const localeSalvo = localStorage.getItem('controlqa_locale');
        console.log(`   Locale salvo: ${localeSalvo}`);
        console.log(`   ✅ Esperado: 'en-US'`);
        console.log(`   ${localeSalvo === 'en-US' ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 6: Evento de Mudança
        // ==========================================
        console.log('📋 TESTE 6: Evento de Mudança de Locale');
        let eventoRecebido = false;
        let localeEvento = null;
        
        const listener = (e) => {
            eventoRecebido = true;
            localeEvento = e.detail.locale;
        };
        
        window.addEventListener('localeChanged', listener);
        i18n.setLocale('pt-BR');
        
        // Aguarda um pouco para o evento ser processado
        await new Promise(resolve => setTimeout(resolve, 100));
        
        window.removeEventListener('localeChanged', listener);
        
        console.log(`   Evento recebido: ${eventoRecebido}`);
        console.log(`   Locale no evento: ${localeEvento}`);
        console.log(`   ✅ Esperado: true, 'pt-BR'`);
        console.log(`   ${eventoRecebido && localeEvento === 'pt-BR' ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 7: Formatação Localizada
        // ==========================================
        console.log('📋 TESTE 7: Formatação Localizada');
        
        // Português
        i18n.setLocale('pt-BR');
        const numeroPT = formatNumberByLocale(1234.56, { style: 'currency', currency: 'BRL' });
        const dataPT = formatDateByLocale(new Date('2025-01-15'), { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        console.log(`   PT-BR - Número: ${numeroPT}`);
        console.log(`   PT-BR - Data: ${dataPT}`);
        
        // Inglês
        i18n.setLocale('en-US');
        const numeroEN = formatNumberByLocale(1234.56, { style: 'currency', currency: 'USD' });
        const dataEN = formatDateByLocale(new Date('2025-01-15'), { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        console.log(`   EN-US - Número: ${numeroEN}`);
        console.log(`   EN-US - Data: ${dataEN}`);
        console.log(`   ✅ Esperado: Formatações diferentes entre PT e EN`);
        console.log(`   ${numeroPT !== numeroEN && dataPT !== dataEN ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 8: Verificar Traduções Existentes
        // ==========================================
        console.log('📋 TESTE 8: Verificar Traduções Existentes');
        i18n.setLocale('pt-BR');
        const temSave = i18n.hasTranslation('common.save');
        const temInexistente = i18n.hasTranslation('common.inexistente');
        console.log(`   'common.save' existe: ${temSave}`);
        console.log(`   'common.inexistente' existe: ${temInexistente}`);
        console.log(`   ✅ Esperado: true, false`);
        console.log(`   ${temSave && !temInexistente ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 9: Adicionar Tradução Customizada
        // ==========================================
        console.log('📋 TESTE 9: Adicionar Tradução Customizada');
        i18n.addTranslations('pt-BR', {
            'test.hello': 'Olá, {name}!'
        });
        const traducaoCustom = i18n.t('test.hello', { name: 'Mundo' });
        console.log(`   Tradução customizada: ${traducaoCustom}`);
        console.log(`   ✅ Esperado: 'Olá, Mundo!'`);
        console.log(`   ${traducaoCustom === 'Olá, Mundo!' ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // TESTE 10: Restaurar Idioma Padrão
        // ==========================================
        console.log('📋 TESTE 10: Restaurar Idioma Padrão');
        i18n.setLocale('pt-BR');
        const localeFinal = i18n.getLocale();
        console.log(`   Idioma final: ${localeFinal}`);
        console.log(`   ✅ Esperado: 'pt-BR'`);
        console.log(`   ${localeFinal === 'pt-BR' ? '✅ PASSOU' : '❌ FALHOU'}\n`);
        
        // ==========================================
        // RESUMO
        // ==========================================
        console.log('📊 === RESUMO DOS TESTES ===');
        console.log('✅ Todos os testes foram executados!');
        console.log('\n💡 DICAS:');
        console.log('   - Para mudar o idioma, use: i18n.setLocale("en-US") ou i18n.setLocale("pt-BR")');
        console.log('   - Para traduzir, use: i18n.t("common.save")');
        console.log('   - O idioma é salvo automaticamente no localStorage');
        console.log('   - Um evento "localeChanged" é disparado quando o idioma muda');
        console.log('\n🌐 === TESTE CONCLUÍDO ===');
        
    } catch (error) {
        console.error('❌ Erro ao executar testes:', error);
        console.error('   Stack:', error.stack);
    }
})();

