#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');

console.log('🧪 AI Trip Planner - Test Runner');
console.log('================================\n');

const testSuites = [
  {
    name: 'Google Maps API Integration',
    file: 'googleMaps.test.js',
    description: 'Tests Google Maps geocoding, places search, and place details'
  },
  {
    name: 'OpenWeather API Integration',
    file: 'openWeather.test.js',
    description: 'Tests weather forecast, current weather, and weather alerts'
  },
  {
    name: 'Firestore Database Integration',
    file: 'firestore.test.js',
    description: 'Tests database operations, caching, and data persistence'
  },
  {
    name: 'MCP Tools Integration',
    file: 'mcpTools.test.js',
    description: 'Tests all MCP tools: location, places, weather, transportation, booking, cost, personalization'
  },
  {
    name: 'MCP Decision Engine',
    file: 'mcpDecisionEngine.test.js',
    description: 'Tests LLM decision engine, plan creation, and itinerary generation'
  },
  {
    name: 'Booking and Payment Services',
    file: 'bookingPayment.test.js',
    description: 'Tests EMT booking service and payment processing'
  },
  {
    name: 'API Integration Tests',
    file: 'integration.test.js',
    description: 'Tests end-to-end API workflows and error handling'
  },
  {
    name: 'Chat System Integration',
    file: 'chatSystem.test.js',
    description: 'Tests WebSocket chat system, real-time updates, and room management'
  }
];

function runTestSuite(suite) {
  console.log(`\n🔍 Running: ${suite.name}`);
  console.log(`📝 ${suite.description}`);
  console.log('─'.repeat(60));
  
  try {
    const testPath = path.join(__dirname, suite.file);
    const command = `npx jest ${testPath} --verbose --detectOpenHandles --forceExit`;
    
    console.log(`Executing: ${command}\n`);
    execSync(command, { 
      stdio: 'inherit',
      cwd: path.join(__dirname, '..', '..')
    });
    
    console.log(`\n✅ ${suite.name} - PASSED\n`);
    return true;
  } catch (error) {
    console.log(`\n❌ ${suite.name} - FAILED`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

function runAllTests() {
  console.log('🚀 Running all test suites...\n');
  
  const results = testSuites.map(suite => ({
    name: suite.name,
    passed: runTestSuite(suite)
  }));
  
  console.log('\n📊 Test Results Summary');
  console.log('======================');
  
  results.forEach(result => {
    const status = result.passed ? '✅ PASSED' : '❌ FAILED';
    console.log(`${status} - ${result.name}`);
  });
  
  const passedCount = results.filter(r => r.passed).length;
  const totalCount = results.length;
  
  console.log(`\n📈 Overall: ${passedCount}/${totalCount} test suites passed`);
  
  if (passedCount === totalCount) {
    console.log('🎉 All tests passed! Your system is working correctly.');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed. Please check the output above for details.');
    process.exit(1);
  }
}

function runSpecificTest(testName) {
  const suite = testSuites.find(s => 
    s.name.toLowerCase().includes(testName.toLowerCase()) ||
    s.file.toLowerCase().includes(testName.toLowerCase())
  );
  
  if (!suite) {
    console.log(`❌ Test suite not found: ${testName}`);
    console.log('Available test suites:');
    testSuites.forEach(s => console.log(`  - ${s.name} (${s.file})`));
    process.exit(1);
  }
  
  console.log(`🎯 Running specific test: ${suite.name}\n`);
  const success = runTestSuite(suite);
  process.exit(success ? 0 : 1);
}

function showHelp() {
  console.log('AI Trip Planner - Test Runner');
  console.log('Usage: node runTests.js [options]');
  console.log('');
  console.log('Options:');
  console.log('  --all, -a          Run all test suites (default)');
  console.log('  --test <name>      Run specific test suite');
  console.log('  --help, -h         Show this help message');
  console.log('');
  console.log('Available test suites:');
  testSuites.forEach(suite => {
    console.log(`  ${suite.file.padEnd(25)} - ${suite.description}`);
  });
  console.log('');
  console.log('Examples:');
  console.log('  node runTests.js --all');
  console.log('  node runTests.js --test google');
  console.log('  node runTests.js --test weather');
  console.log('  node runTests.js --test mcp');
  console.log('  node runTests.js --test integration');
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  showHelp();
} else if (args.includes('--test') || args.includes('-t')) {
  const testIndex = args.findIndex(arg => arg === '--test' || arg === '-t');
  const testName = args[testIndex + 1];
  if (!testName) {
    console.log('❌ Please specify a test name after --test');
    showHelp();
    process.exit(1);
  }
  runSpecificTest(testName);
} else if (args.includes('--all') || args.includes('-a') || args.length === 0) {
  runAllTests();
} else {
  console.log('❌ Invalid arguments');
  showHelp();
  process.exit(1);
}
